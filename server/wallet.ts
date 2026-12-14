import crypto from 'node:crypto';
import QRCode from 'qrcode';
import {
  customerDisplayName,
  type Card,
  type CardDesign,
  type Customer,
  type Organization,
  type PassLayout,
  type Program,
  type WalletPass,
} from '../src/shared/types.ts';

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 320,
    margin: 2,
    color: {
      dark: '#0B0B0B',
      light: '#FAF4F2',
    },
  });
}

export async function generateQrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: 'svg',
    margin: 1,
    color: {
      dark: '#0B0B0B',
      light: '#FAF4F2',
    },
  });
}

function resolvePrimaryBalance(program: Program, card: Card, layout: PassLayout, currency: string): string {
  switch (layout) {
    case 'stamp':
      return `${card.balance_stamps} / ${program.stamps_required || 8} Stamps`;
    case 'points':
      return `${card.balance_points.toLocaleString('en-US')} pts`;
    case 'tier':
      return `${card.balance_points.toLocaleString('en-US')} pts (${card.lifetime_spend_minor > 0 ? `$${(card.lifetime_spend_minor / 100).toFixed(0)} lifetime` : 'Member'})`;
    case 'prepaid':
      return `${currency} ${(card.balance_credit_minor / 100).toFixed(2)}`;
    case 'membership':
      return card.status === 'active' ? 'Active Membership' : card.status.toUpperCase();
    case 'multipass':
      return `${card.balance_stamps} Credits Left`;
    case 'coupon':
      return 'Offer Ready';
  }
}

export function buildApplePassPayload(
  org: Organization,
  program: Program,
  card: Card,
  customer: Customer,
  design: CardDesign | undefined,
  applePass: WalletPass | undefined,
  appUrl: string,
) {
  const passTypeIdentifier = process.env['APPLE_PASS_TYPE_ID'] || 'pass.cards.passmark.loyalty';
  const teamIdentifier = process.env['APPLE_TEAM_ID'] || 'PASSMARK01';
  const layout: PassLayout = design?.layout || program.config.pass_layout || 'stamp';
  const primaryBalance = resolvePrimaryBalance(program, card, layout, org.default_currency);
  const memberName = customerDisplayName(customer);
  const serial = applePass?.serial_number || `AP-${card.member_code}`;

  return {
    formatVersion: 1,
    passTypeIdentifier,
    serialNumber: serial,
    teamIdentifier,
    organizationName: org.name,
    description: `${org.name} — ${program.name}`,
    backgroundColor: design?.background_color || '#0B0B0B',
    foregroundColor: design?.foreground_color || '#FAF4F2',
    labelColor: design?.label_color || '#C9A9AC',
    logoText: design?.label_text?.['en']?.['logo'] || org.name,
    webServiceURL: `${appUrl}/api/wallet/apple`,
    authenticationToken:
      applePass?.auth_token ||
      crypto
        .createHash('sha256')
        .update(`${card.id}:${design?.current_version || 1}`)
        .digest('hex')
        .slice(0, 32),
    barcode: {
      message: card.member_code,
      format: 'PKBarcodeFormatQR',
      messageEncoding: 'iso-8859-1',
      altText: card.member_code,
    },
    barcodes: [
      {
        message: card.member_code,
        format: 'PKBarcodeFormatQR',
        messageEncoding: 'iso-8859-1',
        altText: card.member_code,
      },
    ],
    storeCard: {
      headerFields: [
        {
          key: 'version',
          label: 'DESIGN REV',
          value: `v${applePass?.design_version || design?.current_version || 1}`,
        },
      ],
      primaryFields: [
        {
          key: 'balance',
          label: design?.label_text?.['en']?.['header'] || program.name.toUpperCase(),
          value: primaryBalance,
        },
      ],
      secondaryFields: [
        {
          key: 'member',
          label: 'MEMBER',
          value: memberName,
        },
        {
          key: 'rounds',
          label: 'ROUNDS COMPLETED',
          value: String(card.rounds_completed),
        },
      ],
      auxiliaryFields: [
        {
          key: 'reward_title',
          label: 'REWARD',
          value: program.config.reward_title || program.description || program.name,
        },
      ],
      backFields: [
        {
          key: 'web_card',
          label: 'Customer Web Card',
          value: `${appUrl}/?view=card&code=${encodeURIComponent(card.member_code)}`,
        },
        {
          key: 'terms',
          label: 'Program Note',
          value: design?.label_text?.['en']?.['footer'] || 'Present this pass at checkout to earn and redeem.',
        },
      ],
    },
  };
}

export function buildGoogleWalletObject(
  org: Organization,
  program: Program,
  card: Card,
  customer: Customer,
  design: CardDesign | undefined,
  googlePass: WalletPass | undefined,
  appUrl: string,
) {
  const issuerId = process.env['GOOGLE_WALLET_ISSUER_ID'] || '3388000000022901234';
  const layout: PassLayout = design?.layout || program.config.pass_layout || 'stamp';
  const classId = `${issuerId}.${org.slug.replace(/[^a-zA-Z0-9_]/g, '_')}_${layout}`;
  const objectId = googlePass?.serial_number || `${issuerId}.${card.member_code.replace(/[^a-zA-Z0-9_]/g, '_')}`;
  const memberName = customerDisplayName(customer);

  const loyaltyPointsLabel =
    layout === 'prepaid'
      ? 'Credit'
      : layout === 'stamp'
        ? 'Stamps'
        : layout === 'multipass'
          ? 'Credits'
          : 'Points';

  const loyaltyPointsValue =
    layout === 'prepaid'
      ? `${(card.balance_credit_minor / 100).toFixed(2)}`
      : layout === 'stamp'
        ? `${card.balance_stamps}/${program.stamps_required || 8}`
        : layout === 'multipass'
          ? `${card.balance_stamps}`
          : `${card.balance_points}`;

  const loyaltyObject = {
    id: objectId,
    classId,
    state: card.status === 'active' ? 'ACTIVE' : 'INACTIVE',
    accountId: card.member_code,
    accountName: memberName,
    hexBackgroundColor: design?.background_color || '#8E1B24',
    loyaltyPoints: {
      label: loyaltyPointsLabel,
      balance: {
        string: loyaltyPointsValue,
      },
    },
    secondaryLoyaltyPoints: {
      label: 'Rounds',
      balance: {
        int: card.rounds_completed,
      },
    },
    barcode: {
      type: 'QR_CODE',
      value: card.member_code,
      alternateText: card.member_code,
    },
    textModulesData: [
      {
        header: 'Reward',
        body: program.config.reward_title || program.name,
        id: 'reward_info',
      },
      {
        header: 'Web Card & Mini-App',
        body: `${appUrl}/?view=card&code=${card.member_code}`,
        id: 'web_link',
      },
    ],
  };

  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      iss: process.env['GOOGLE_WALLET_ISSUER_ID'] ? 'passmark-wallet-service' : 'demo-unsigned-wallet-issuer',
      aud: 'google',
      typ: 'savetowallet',
      iat: Math.floor(Date.now() / 1000),
      origins: [appUrl],
      payload: {
        loyaltyObjects: [loyaltyObject],
      },
    }),
  ).toString('base64url');

  const signature = crypto
    .createHmac('sha256', process.env['SESSION_SECRET'] || 'passmark-dev-wallet-preview')
    .update(`${header}.${payload}`)
    .digest('base64url');

  return {
    classId,
    objectId,
    loyaltyObject,
    jwtPreview: `${header}.${payload}.${signature}`,
    saveUrl: `https://pay.google.com/gp/v/save/${header}.${payload}.${signature}`,
    isSignedWithProductionKey: Boolean(process.env['GOOGLE_WALLET_SERVICE_ACCOUNT_JSON']),
  };
}
