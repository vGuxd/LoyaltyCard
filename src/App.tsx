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
  const params = new URLSearchParams(window.location.search);
  const rawView = params.get('view');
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
    orgId: params.get('org') || DEMO_ORG_ID,
    programId: params.get('program') || undefined,
    referralCode: params.get('ref') || undefined,
    memberCode: params.get('code') || 'PM-RC-1042',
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
    const url = new URL(window.location.href);
    url.search = '';
    if (nextView !== 'marketing') {
      url.searchParams.set('view', nextView);
    }
    if (params?.org) {
      setOrgId(params.org);
      url.searchParams.set('org', params.org);
    }
    if (params?.program) {
      setProgramId(params.program);
      url.searchParams.set('program', params.program);
    } else {
      setProgramId(undefined);
    }
    if (params?.ref) {
      setReferralCode(params.ref);
      url.searchParams.set('ref', params.ref);
    } else {
      setReferralCode(undefined);
    }
    if (params?.code) {
      setMemberCode(params.code);
      url.searchParams.set('code', params.code);
    }
    window.history.pushState({}, '', url.toString());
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
    return () => window.removeEventListener('popstate', onPop);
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
