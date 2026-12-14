import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { CustomerJoinPage, CustomerWebCard } from './components/CustomerJoinAndCard.tsx';
import { MarketingSite, type AppView } from './components/MarketingSite.tsx';
import { MerchantDashboard } from './components/MerchantDashboard.tsx';
import { OnboardingWizard } from './components/OnboardingWizard.tsx';
import { OfflineIndicator } from './components/PWAControls.tsx';
import { StaffScannerPWA } from './components/StaffScannerPWA.tsx';

const DEMO_ORG_ID = '11111111-1111-4111-8111-111111111111';

function readInitialRoute(): {
  view: AppView;
  orgId: string;
  programId?: string;
  referralCode?: string;
  memberCode: string;
} {
  const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hashRaw.startsWith('?') ? hashRaw.slice(1) : hashRaw);
  const searchParams = new URLSearchParams(window.location.search);
  const getParam = (key: string) => searchParams.get(key) || hashParams.get(key);

  const rawView = getParam('view');
  const view: AppView =
    rawView === 'dashboard' ||
    rawView === 'onboarding' ||
    rawView === 'scanner' ||
    rawView === 'join' ||
    rawView === 'card'
      ? rawView
      : 'marketing';

  return {
    view,
    orgId: getParam('org') || DEMO_ORG_ID,
    programId: getParam('program') || undefined,
    referralCode: getParam('ref') || undefined,
    memberCode: getParam('code') || 'PM-RC-1042',
  };
}

export default function App() {
  const initial = readInitialRoute();
  const [view, setView] = useState<AppView>(initial.view);
  const [orgId, setOrgId] = useState<string>(initial.orgId);
  const [programId, setProgramId] = useState<string | undefined>(initial.programId);
  const [referralCode, setReferralCode] = useState<string | undefined>(initial.referralCode);
  const [memberCode, setMemberCode] = useState<string>(initial.memberCode);
  const [merchantToken, setMerchantToken] = useState<string | null>(null);

  const navigate = useCallback((nextView: AppView, params?: Record<string, string>) => {
    setView(nextView);
    const nextParams = new URLSearchParams();
    if (nextView !== 'marketing') {
      nextParams.set('view', nextView);
    }
    if (params?.org) {
      setOrgId(params.org);
      nextParams.set('org', params.org);
    }
    if (params?.program) {
      setProgramId(params.program);
      nextParams.set('program', params.program);
    } else {
      setProgramId(undefined);
    }
    if (params?.ref) {
      setReferralCode(params.ref);
      nextParams.set('ref', params.ref);
    } else {
      setReferralCode(undefined);
    }
    if (params?.code) {
      setMemberCode(params.code);
      nextParams.set('code', params.code);
    }

    if (window.location.protocol === 'file:') {
      window.location.hash = nextParams.toString();
    } else {
      try {
        const url = new URL(window.location.href);
        url.search = nextParams.toString() ? `?${nextParams.toString()}` : '';
        window.history.pushState({}, '', url.toString());
      } catch {
        window.location.hash = nextParams.toString();
      }
    }
    window.scrollTo({ top: 0 });
  }, []);

  useEffect(() => {
    const onPop = () => {
      const parsed = readInitialRoute();
      setView(parsed.view);
      setOrgId(parsed.orgId);
      setProgramId(parsed.programId);
      setReferralCode(parsed.referralCode);
      setMemberCode(parsed.memberCode);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <OfflineIndicator />
      {view === 'marketing' && <MarketingSite onNavigate={navigate} />}
      {view === 'onboarding' && (
        <OnboardingWizard
          onNavigate={navigate}
          onOrgCreated={(newOrgId, token) => {
            setOrgId(newOrgId);
            setMerchantToken(token);
          }}
        />
      )}
      {view === 'dashboard' && (
        <MerchantDashboard
          orgId={orgId}
          merchantToken={merchantToken}
          onTokenChange={(nextOrgId, nextToken) => {
            setOrgId(nextOrgId);
            setMerchantToken(nextToken || null);
          }}
          onNavigate={navigate}
        />
      )}
      {view === 'scanner' && <StaffScannerPWA orgId={orgId} onNavigate={navigate} />}
      {view === 'join' && (
        <CustomerJoinPage
          orgId={orgId}
          initialProgramId={programId}
          initialReferralCode={referralCode}
          onNavigate={navigate}
        />
      )}
      {view === 'card' && <CustomerWebCard memberCode={memberCode} onNavigate={navigate} />}
    </MotionConfig>
  );
}
