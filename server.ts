import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { DEMO_ORG_ID, EntitlementError, store } from './server/store.ts';
import { buildApplePassPayload, buildGoogleWalletObject, generateQrDataUrl, generateQrSvg } from './server/wallet.ts';
import type { ChannelType, LedgerType, LedgerUnit } from './src/shared/types.ts';

dotenv.config();

const PORT = Number(process.env['PORT'] || 3000);
const SESSION_SECRET = process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');

interface SessionPayload {
  sub: string;
  orgId: string;
  role: string;
  label: string;
  exp: number;
}

function signToken(payload: Omit<SessionPayload, 'exp'>, ttlSeconds = 60 * 60 * 12): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isSafeWebhookUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host === 'metadata.google.internal') {
      return false;
    }
    const ipVersion = net.isIP(host);
    if (ipVersion === 4) {
      const parts = host.split('.').map(Number);
      if (
        parts[0] === 127 ||
        parts[0] === 10 ||
        parts[0] === 0 ||
        (parts[0] === 169 && parts[1] === 254) ||
        (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) ||
        (parts[0] === 192 && parts[1] === 168)
      ) {
        return false;
      }
    }
    if (ipVersion === 6 && (host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd'))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

interface AuthedRequest extends Request {
  session?: SessionPayload;
  orgId?: string;
}

function getTenantOrgId(req: Request): string {
  const headerOrg = req.header('x-org-id');
  const queryOrg = typeof req.query['orgId'] === 'string' ? req.query['orgId'] : undefined;
  const orgId = headerOrg || queryOrg || DEMO_ORG_ID;
  store.getOrg(orgId);
  return orgId;
}

function requireStaffOrMerchant(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = req.header('authorization');
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const session = verifyToken(auth.slice('Bearer '.length).trim());
  if (!session) {
    res.status(401).json({ error: 'Session expired or invalid' });
    return;
  }
  req.session = session;
  req.orgId = session.orgId;
  next();
}

function handleError(res: Response, err: unknown) {
  if (err instanceof EntitlementError) {
    res.status(403).json({
      error: err.message,
      code: err.code,
      entitlement: err.entitlement,
      requiredPlan: err.requiredPlan,
    });
    return;
  }
  if (err instanceof z.ZodError) {
    res.status(400).json({ error: err.issues[0]?.message || 'Invalid request data' });
    return;
  }
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  res.status(400).json({ error: message });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/public/pricing', (_req, res) => {
    res.json(store.getPublicPricing());
  });

  app.get('/api/public/org/:orgId', (req, res) => {
    try {
      const orgId = req.params.orgId || DEMO_ORG_ID;
      const snap = store.getOrgSnapshot(orgId);
      res.json({
        org: snap.org,
        business: snap.business,
        locations: snap.locations,
        programs: snap.programs.filter((p) => p.status === 'active'),
        card_designs: snap.card_designs,
        app_profile: snap.app_profile,
        app_links: snap.app_links,
        news_posts: snap.news_posts,
        products: snap.products.filter((p) => p.is_active),
        coupons: snap.coupons.filter((c) => c.status === 'issued'),
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/qr/svg', async (req, res) => {
    try {
      const text = typeof req.query['text'] === 'string' && req.query['text'].length > 0 ? req.query['text'] : 'PM-RC-1042';
      const svg = await generateQrSvg(text);
      res.type('image/svg+xml').send(svg);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/public/join', async (req, res) => {
    try {
      const schema = z.object({
        orgId: z.string().min(1),
        programId: z.string().min(1),
        firstName: z.string().min(1).max(80),
        lastName: z.string().max(80).optional().default(''),
        email: z.string().email(),
        phoneE164: z.string().max(40).optional().default(''),
        referralCode: z.string().max(32).optional(),
        consents: z.object({
          wallet_push: z.boolean().default(true),
          email: z.boolean().default(false),
          sms: z.boolean().default(false),
        }),
      });
      const parsed = schema.parse(req.body);
      const result = store.joinCustomer({
        orgId: parsed.orgId,
        programId: parsed.programId,
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        email: parsed.email,
        phoneE164: parsed.phoneE164,
        referralCode: parsed.referralCode,
        consents: parsed.consents,
      });
      const qrDataUrl = await generateQrDataUrl(result.card.member_code);
      res.json({ ...result, qrDataUrl });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/public/card/:memberCode', async (req, res) => {
    try {
      const found = store.findCardGlobally(req.params.memberCode);
      if (!found || !found.customer || !found.program) {
        res.status(404).json({ error: 'Card not found' });
        return;
      }
      const snap = store.getOrgSnapshot(found.org.id);
      const qrDataUrl = await generateQrDataUrl(found.card.member_code);
      const appUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
      const appleWalletPass = found.passes.find((w) => w.platform === 'apple');
      const googleWalletPass = found.passes.find((w) => w.platform === 'google');

      const applePass = buildApplePassPayload(
        found.org,
        found.program,
        found.card,
        found.customer,
        found.design,
        appleWalletPass,
        appUrl,
      );
      const googlePass = buildGoogleWalletObject(
        found.org,
        found.program,
        found.card,
        found.customer,
        found.design,
        googleWalletPass,
        appUrl,
      );
      res.json({
        ...found,
        business: snap.business,
        qrDataUrl,
        applePass,
        googlePass,
        app_profile: snap.app_profile,
        app_links: snap.app_links,
        news_posts: snap.news_posts,
        products: snap.products.filter((p) => p.is_active),
        locations: snap.locations,
        hasPaidReviews: snap.plan.code !== 'free',
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/wallet/apple/:memberCode', (req, res) => {
    try {
      const found = store.findCardGlobally(req.params.memberCode);
      if (!found || !found.customer || !found.program) {
        res.status(404).json({ error: 'Pass not found' });
        return;
      }
      const appUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
      const appleWalletPass = found.passes.find((w) => w.platform === 'apple');
      const payload = buildApplePassPayload(
        found.org,
        found.program,
        found.card,
        found.customer,
        found.design,
        appleWalletPass,
        appUrl,
      );
      res.setHeader('Content-Disposition', `attachment; filename="${found.card.member_code}.pass.json"`);
      res.json(payload);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/wallet/google/:memberCode', (req, res) => {
    try {
      const found = store.findCardGlobally(req.params.memberCode);
      if (!found || !found.customer || !found.program) {
        res.status(404).json({ error: 'Pass not found' });
        return;
      }
      const appUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
      const googleWalletPass = found.passes.find((w) => w.platform === 'google');
      const payload = buildGoogleWalletObject(
        found.org,
        found.program,
        found.card,
        found.customer,
        found.design,
        googleWalletPass,
        appUrl,
      );
      res.json(payload);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/public/reviews', (req, res) => {
    try {
      const schema = z.object({
        orgId: z.string().min(1),
        customerId: z.string().min(1),
        locationId: z.string().nullable().optional(),
        rating: z.number().int().min(1).max(5),
        comment: z.string().max(1000).optional().default(''),
      });
      const parsed = schema.parse(req.body);
      const out = store.submitReview(parsed.orgId, {
        customerId: parsed.customerId,
        locationId: parsed.locationId ?? null,
        rating: parsed.rating,
        comment: parsed.comment,
      });
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/public/shop/checkout', async (req, res) => {
    try {
      const schema = z.object({
        orgId: z.string().min(1),
        productId: z.string().min(1),
        customerName: z.string().min(2).max(120),
        buyerEmail: z.string().email(),
      });
      const parsed = schema.parse(req.body);
      const stripeKey = process.env['STRIPE_SECRET_KEY'];
      const snap = store.getOrgSnapshot(parsed.orgId);
      const product = snap.products.find((p) => p.id === parsed.productId);
      if (!product) {
        res.status(404).json({ error: 'Product not found' });
        return;
      }

      let paymentIntent: string | undefined;
      let checkoutUrl: string | null = null;

      if (stripeKey && stripeKey.startsWith('sk_')) {
        const appUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
        const form = new URLSearchParams({
          mode: 'payment',
          success_url: `${appUrl}/?view=card&checkout=success`,
          cancel_url: `${appUrl}/?view=card&checkout=cancelled`,
          customer_email: parsed.buyerEmail,
          'line_items[0][price_data][currency]': product.currency.toLowerCase(),
          'line_items[0][price_data][product_data][name]': product.name,
          'line_items[0][price_data][unit_amount]': String(product.price_minor),
          'line_items[0][quantity]': '1',
        });
        const stripeResp = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });
        if (stripeResp.ok) {
          const data = (await stripeResp.json()) as { id: string; url?: string };
          paymentIntent = data.id;
          checkoutUrl = data.url ?? null;
        }
      }

      const order = store.createOrder(parsed.orgId, {
        productId: parsed.productId,
        customerName: parsed.customerName,
        buyerEmail: parsed.buyerEmail,
        paymentIntent,
      });

      res.json({ order, checkoutUrl, mode: checkoutUrl ? 'stripe_live' : 'interactive_test' });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/auth/merchant', (req, res) => {
    try {
      const schema = z.object({
        orgId: z.string().optional(),
        pin: z.string().optional(),
      });
      const parsed = schema.parse(req.body || {});
      const orgId = parsed.orgId || DEMO_ORG_ID;
      const org = store.getOrg(orgId);

      let label = `${org.name} Owner`;
      let sub = `merchant-${orgId}`;
      let role = 'owner';

      if (parsed.pin) {
        const resPin = store.verifyMemberPin(orgId, parsed.pin);
        if (!resPin) {
          res.status(401).json({ error: 'Invalid staff or owner PIN' });
          return;
        }
        label = `${resPin.user.full_name || resPin.user.email} (${resPin.member.role})`;
        sub = resPin.user.id;
        role = resPin.member.role;
      }

      const token = signToken({ sub, orgId, role, label });
      res.json({ token, org, role, label });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/scanner/pin-login', (req, res) => {
    try {
      const schema = z.object({
        orgId: z.string().optional(),
        pin: z.string().min(4).max(8),
      });
      const parsed = schema.parse(req.body);
      const orgId = parsed.orgId || DEMO_ORG_ID;
      const auth = store.verifyMemberPin(orgId, parsed.pin);
      if (!auth) {
        res.status(401).json({ error: 'Incorrect PIN. Try 1234 (Owner) or 4567 (Staff).' });
        return;
      }
      const token = signToken({
        sub: auth.user.id,
        orgId,
        role: auth.member.role,
        label: auth.user.full_name || auth.user.email,
      });
      const snap = store.getOrgSnapshot(orgId);
      res.json({
        token,
        user: auth.user,
        member: auth.member,
        org: snap.org,
        locations: snap.locations,
        programs: snap.programs,
      });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/onboarding', (req, res) => {
    try {
      const schema = z.object({
        businessName: z.string().min(2).max(100),
        industryCode: z.string().min(2).max(40),
        currency: z.string().length(3).default('USD'),
        locationName: z.string().min(2).max(100),
        locationAddress: z.string().min(2).max(160),
        locationCity: z.string().min(2).max(80),
        templateCode: z.string().min(1),
        programName: z.string().min(2).max(100),
        passLayout: z.enum(['stamp', 'points', 'tier', 'prepaid', 'membership', 'multipass', 'coupon']),
        rewardTitle: z.string().min(2).max(120),
        targetValue: z.number().int().min(1).max(10000).default(8),
        bgColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#0B0B0B'),
        fgColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#FAF4F2'),
        ownerName: z.string().min(2).max(100),
        ownerEmail: z.string().email(),
        ownerPin: z.string().regex(/^\d{4,6}$/).default('1234'),
      });
      const parsed = schema.parse(req.body);
      const created = store.createOnboardedOrg({
        businessName: parsed.businessName,
        industryCode: parsed.industryCode,
        currency: parsed.currency,
        locationName: parsed.locationName,
        locationAddress: parsed.locationAddress,
        locationCity: parsed.locationCity,
        templateCode: parsed.templateCode,
        programName: parsed.programName,
        passLayout: parsed.passLayout,
        rewardTitle: parsed.rewardTitle,
        targetValue: parsed.targetValue,
        bgColor: parsed.bgColor,
        fgColor: parsed.fgColor,
        ownerName: parsed.ownerName,
        ownerEmail: parsed.ownerEmail,
        ownerPin: parsed.ownerPin,
      });
      const token = signToken({
        sub: created.org.id,
        orgId: created.org.id,
        role: 'owner',
        label: `${parsed.ownerName} (owner)`,
      });
      res.json({ ...created, token });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/orgs', (_req, res) => {
    res.json({ organizations: store.listOrgs() });
  });

  app.get('/api/dashboard/snapshot', (req, res) => {
    try {
      const orgId = getTenantOrgId(req);
      res.json(store.getOrgSnapshot(orgId));
    } catch (err) {
      handleError(res, err);
    }
  });

  app.get('/api/scanner/lookup/:memberCode', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const found = store.findCardByMemberCode(req.orgId!, req.params.memberCode);
      if (!found) {
        res.status(404).json({ error: `No card found with code ${req.params.memberCode}` });
        return;
      }
      res.json(found);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/scanner/scan', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        cardId: z.string().min(1),
        locationId: z.string().nullable().optional(),
        action: z.enum(['earn', 'redeem_reward', 'topup', 'spend', 'multipass_use', 'coupon_redeem']),
        amount: z.number().int().min(1).max(100000).default(1),
        spendMinor: z.number().int().min(0).max(1000000).optional().default(0),
        idempotencyKey: z.string().min(6).max(128),
        couponCode: z.string().optional(),
        reason: z.string().max(200).optional(),
      });
      const parsed = schema.parse(req.body);
      const snap = store.getOrgSnapshot(req.orgId!);
      const card = snap.cards.find((c) => c.id === parsed.cardId);
      if (!card) {
        res.status(404).json({ error: 'Card not found' });
        return;
      }
      const program = snap.programs.find((p) => p.id === card.program_id);
      if (!program) {
        res.status(404).json({ error: 'Program not found' });
        return;
      }
      const design = snap.card_designs.find((d) => d.id === card.design_id || d.program_id === program.id);
      const layout = design?.layout || program.config.pass_layout || 'stamp';
      const staffUserId = req.session!.sub.startsWith('merchant-') ? null : req.session!.sub;

      if (parsed.action === 'coupon_redeem' && parsed.couponCode) {
        const coupon = store.redeemCouponByCode(req.orgId!, parsed.couponCode, staffUserId, parsed.locationId ?? null);
        res.json({ duplicate: false, coupon, triggeredMessages: [`Redeemed coupon ${coupon.code}`] });
        return;
      }

      let unit: LedgerUnit = 'stamp';
      let entryType: LedgerType = 'earn';
      let delta = parsed.amount;

      if (parsed.action === 'earn') {
        if (layout === 'points' || layout === 'tier') {
          unit = 'point';
          const rate = program.points_per_currency || 10;
          const tier = snap.program_tiers.find((t) => t.id === card.current_tier_id);
          const mult = tier?.benefits.multiplier ?? 1;
          delta = parsed.spendMinor > 0 ? Math.max(1, Math.round((parsed.spendMinor / 100) * rate * mult)) : parsed.amount;
        } else {
          unit = 'stamp';
          delta = parsed.amount;
        }
      } else if (parsed.action === 'redeem_reward') {
        if (layout === 'points' || layout === 'tier') {
          unit = 'point';
          entryType = 'redeem';
          delta = -(program.config.target_value || 500);
        } else {
          const openCoupon = snap.coupons.find((c) => c.customer_id === card.customer_id && c.status === 'issued');
          if (openCoupon) {
            store.redeemCouponByCode(req.orgId!, openCoupon.code, staffUserId, parsed.locationId ?? null);
          }
          unit = 'stamp';
          entryType = 'redeem';
          delta = -Math.min(card.balance_stamps, 1);
          if (delta === 0) {
            res.json({ duplicate: false, redeemedCoupon: openCoupon || null, triggeredMessages: ['Reward redeemed at counter.'] });
            return;
          }
        }
      } else if (parsed.action === 'topup') {
        unit = 'credit';
        entryType = 'bonus';
        delta = parsed.spendMinor > 0 ? parsed.spendMinor : parsed.amount * 100;
      } else if (parsed.action === 'spend') {
        unit = 'credit';
        entryType = 'redeem';
        delta = -(parsed.spendMinor > 0 ? parsed.spendMinor : parsed.amount * 100);
      } else if (parsed.action === 'multipass_use') {
        unit = 'stamp';
        entryType = 'redeem';
        delta = -1;
      }

      const result = store.postLedgerEntry({
        orgId: req.orgId!,
        cardId: card.id,
        unit,
        entryType,
        amount: delta,
        source: 'scanner_app',
        locationId: parsed.locationId ?? null,
        staffUserId,
        spendMinor: parsed.spendMinor,
        reason: parsed.reason || `${parsed.action} at counter`,
        idempotencyKey: parsed.idempotencyKey,
      });
      res.json(result);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/scanner/reverse', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({ entryId: z.number().int().positive() });
      const { entryId } = schema.parse(req.body);
      const staffUserId = req.session!.sub.startsWith('merchant-') ? null : req.session!.sub;
      const out = store.reverseLedgerEntry(req.orgId!, entryId, staffUserId);
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/programs', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(100),
        passLayout: z.enum(['stamp', 'points', 'tier', 'prepaid', 'membership', 'multipass', 'coupon']),
        stampsRequired: z.number().int().min(1).max(10000).default(8),
        rewardTitle: z.string().min(2).max(140),
        pointsPerCurrency: z.number().min(0).max(1000).default(10),
        requireAmount: z.boolean().default(false),
        maxEarnsPerDay: z.number().int().min(1).max(50).default(4),
        cooldownSeconds: z.number().int().min(0).max(86400).default(600),
      });
      const parsed = schema.parse(req.body);
      const out = store.createProgramAndDesign(req.orgId!, {
        name: parsed.name,
        passLayout: parsed.passLayout,
        stampsRequired: parsed.stampsRequired,
        rewardTitle: parsed.rewardTitle,
        pointsPerCurrency: parsed.pointsPerCurrency,
        requireAmount: parsed.requireAmount,
        maxEarnsPerDay: parsed.maxEarnsPerDay,
        cooldownSeconds: parsed.cooldownSeconds,
      });
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/designs/publish', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        designId: z.string().min(1),
        layoutMode: z.enum(['template', 'custom']),
        bgColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        fgColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        labelColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
        logoText: z.string().min(1).max(40),
        headerLabel: z.string().min(1).max(40),
        footerNote: z.string().max(240),
        overlayKey: z.enum(['dots', 'hatch', 'grid', 'solid']),
        stampIconKey: z.enum(['cup', 'star', 'check', 'ticket', 'crown']),
        layoutConfig: z
          .object({
            show_tier_badge: z.boolean().optional(),
            show_next_milestone: z.boolean().optional(),
            auxiliary_fields: z.array(z.string()).optional(),
          })
          .default({}),
        applyToExisting: z.boolean().default(false),
      });
      const parsed = schema.parse(req.body);
      const out = store.publishCardDesignVersion(req.orgId!, {
        designId: parsed.designId,
        layoutMode: parsed.layoutMode,
        bgColor: parsed.bgColor,
        fgColor: parsed.fgColor,
        labelColor: parsed.labelColor,
        logoText: parsed.logoText,
        headerLabel: parsed.headerLabel,
        footerNote: parsed.footerNote,
        overlayKey: parsed.overlayKey,
        stampIconKey: parsed.stampIconKey,
        layoutConfig: parsed.layoutConfig,
        applyToExisting: parsed.applyToExisting,
      });
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/designs/:versionId/apply', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const out = store.applyDesignVersionToCards(req.orgId!, req.params.versionId);
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/coupons', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        code: z.string().min(3).max(24),
        name: z.string().min(2).max(100),
        terms: z.string().max(240).default(''),
        daysValid: z.number().int().min(1).max(365).default(30),
      });
      const parsed = schema.parse(req.body);
      const out = store.createCoupon(req.orgId!, {
        code: parsed.code,
        name: parsed.name,
        terms: parsed.terms,
        daysValid: parsed.daysValid,
      });
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/campaigns', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(100),
        kind: z.enum(['one_off', 'automation']),
        trigger: z.enum(['welcome', 'birthday', 'win_back', 'near_location', 'all_stamps_collected', 'nth_visit', 'reward_ready', 'coupon_expiring', 'post_booking', 'calendar_date', 'weekly', 'tier_upgrade']).nullable().default(null),
        channel: z.enum(['wallet_push', 'app_push', 'web_push', 'sms', 'email', 'whatsapp', 'instagram', 'messenger']),
        segmentId: z.string().nullable().default(null),
        subject: z.string().min(2).max(120),
        body: z.string().min(2).max(500),
        sendWindowFrom: z.string().default('09:00'),
        sendWindowTo: z.string().default('20:00'),
        cooldownDays: z.number().int().min(1).max(90).default(7),
      });
      const parsed = schema.parse(req.body);
      const campaign = store.createCampaign(req.orgId!, {
        name: parsed.name,
        kind: parsed.kind,
        trigger: parsed.trigger,
        channel: parsed.channel as ChannelType,
        segmentId: parsed.segmentId,
        subject: parsed.subject,
        body: parsed.body,
        sendWindowFrom: parsed.sendWindowFrom,
        sendWindowTo: parsed.sendWindowTo,
        cooldownDays: parsed.cooldownDays,
      });
      res.json({ campaign });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/campaigns/:id/send', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const out = store.sendCampaign(req.orgId!, req.params.id);
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/conversations/:id/reply', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({ body: z.string().min(1).max(1000) });
      const { body } = schema.parse(req.body);
      const staffUserId = req.session!.sub.startsWith('merchant-') ? null : req.session!.sub;
      const out = store.replyToConversation(req.orgId!, req.params.id, body, staffUserId);
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/gdpr/request', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        customerId: z.string().min(1),
        kind: z.enum(['export', 'erase']),
      });
      const parsed = schema.parse(req.body);
      const out = store.processDataRequest(req.orgId!, parsed.customerId, parsed.kind);
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/locations', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(100),
        addressLine: z.string().min(2).max(160),
        city: z.string().min(2).max(80),
        googleReviewUrl: z.string().url().optional().or(z.literal('')),
      });
      const parsed = schema.parse(req.body);
      const location = store.addLocation(req.orgId!, {
        name: parsed.name,
        addressLine: parsed.addressLine,
        city: parsed.city,
        googleReviewUrl: parsed.googleReviewUrl,
      });
      res.json({ location });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/staff', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        fullName: z.string().min(2).max(100),
        email: z.string().email(),
        role: z.enum(['owner', 'admin', 'manager', 'staff', 'analyst']),
        locationId: z.string().nullable().default(null),
        pin: z.string().regex(/^\d{4,6}$/, 'PIN must be 4-6 digits'),
      });
      const parsed = schema.parse(req.body);
      const member = store.addStaffMember(req.orgId!, {
        fullName: parsed.fullName,
        email: parsed.email,
        role: parsed.role,
        locationId: parsed.locationId,
        pin: parsed.pin,
      });
      res.json({ member });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/bookings', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        locationId: z.string().min(1),
        customerId: z.string().min(1),
        serviceId: z.string().nullable().default(null),
        partySize: z.number().int().min(1).max(30).default(2),
        startsAt: z.string().min(4),
        notes: z.string().max(300).default(''),
      });
      const parsed = schema.parse(req.body);
      const booking = store.createBooking(req.orgId!, {
        locationId: parsed.locationId,
        customerId: parsed.customerId,
        serviceId: parsed.serviceId,
        partySize: parsed.partySize,
        startsAt: parsed.startsAt,
        notes: parsed.notes,
      });
      res.json({ booking });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.patch('/api/bookings/:id', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({ status: z.enum(['pending', 'confirmed', 'completed', 'cancelled', 'no_show']) });
      const { status } = schema.parse(req.body);
      const booking = store.updateBookingStatus(req.orgId!, req.params.id, status);
      res.json({ booking });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/shop/products', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(120),
        kind: z.enum(['gift_card', 'membership', 'prepaid_bundle', 'voucher', 'item']),
        priceMinor: z.number().int().min(50).max(500000),
        description: z.string().max(400).default(''),
      });
      const parsed = schema.parse(req.body);
      const product = store.createProduct(req.orgId!, {
        name: parsed.name,
        kind: parsed.kind,
        priceMinor: parsed.priceMinor,
        description: parsed.description,
      });
      res.json({ product });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/miniapp', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        title: z.string().min(2).max(140),
        tagline: z.string().max(400),
        openingHours: z.string().max(120),
        wifiNote: z.string().max(120).default(''),
        links: z.array(z.object({ title: z.string().min(1).max(80), url: z.string().min(1).max(300) })).optional(),
        newPost: z.object({ title: z.string().max(120), body: z.string().max(600) }).optional(),
      });
      const parsed = schema.parse(req.body);
      const out = store.updateMiniApp(req.orgId!, {
        title: parsed.title,
        tagline: parsed.tagline,
        openingHours: parsed.openingHours,
        wifiNote: parsed.wifiNote,
        links: parsed.links?.map((l) => ({ title: l.title, url: l.url })),
        newPost: parsed.newPost ? { title: parsed.newPost.title, body: parsed.newPost.body } : undefined,
      });
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/webhooks', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({ url: z.string().url(), events: z.array(z.string()).min(1) });
      const parsed = schema.parse(req.body);
      if (!isSafeWebhookUrl(parsed.url)) {
        res.status(400).json({ error: 'Webhook URL must be a public http/https endpoint' });
        return;
      }
      const webhook = store.addWebhook(req.orgId!, parsed.url, parsed.events);
      res.json({ webhook });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/webhooks/:id/test', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const delivery = store.testWebhook(req.orgId!, req.params.id);
      res.json({ delivery });
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/billing/plan', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        planCode: z.enum(['free', 'starter', 'growth', 'scale']),
        interval: z.enum(['month', 'year']),
        addons: z.array(z.string()).optional(),
      });
      const parsed = schema.parse(req.body);
      const out = store.updatePlan(req.orgId!, parsed.planCode, parsed.interval, parsed.addons);
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  app.post('/api/customers/import', requireStaffOrMerchant, (req: AuthedRequest, res) => {
    try {
      const schema = z.object({
        rows: z.array(
          z.object({
            first_name: z.string().min(1),
            last_name: z.string().optional().default(''),
            email: z.string().email(),
            phone: z.string().optional(),
          }),
        ),
      });
      const parsed = schema.parse(req.body);
      const out = store.importCustomersCsv(
        req.orgId!,
        parsed.rows.map((r) => ({
          first_name: r.first_name,
          last_name: r.last_name,
          email: r.email,
          phone: r.phone,
        })),
      );
      res.json(out);
    } catch (err) {
      handleError(res, err);
    }
  });

  const isProd = process.env['NODE_ENV'] === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Passmark server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
