import { useEffect, useState } from 'react';
import { PklProvider, usePkl } from './context/PklContext';
import { AppShell, NavTab } from './components/AppShell';
import { LoginPage } from './pages/LoginPage';
import { RingkasanPage } from './pages/RingkasanPage';
import { PesertaPage } from './pages/PesertaPage';
import { AbsensiPage } from './pages/AbsensiPage';
import { ProgresPage } from './pages/ProgresPage';
import { ProyekPage } from './pages/ProyekPage';
import { TinjauanPage } from './pages/TinjauanPage';
import { LaporanAiPage } from './pages/LaporanAiPage';
import { PengaturanPage } from './pages/PengaturanPage';

const PARTICIPANT_TABS: NavTab[] = ['absensi', 'proyek', 'laporan'];

function MainApp() {
  const { isAuthenticated, activeRole, canReviewAny, canManageProgram } = usePkl();
  const [activeTab, setActiveTab] = useState<NavTab>('ringkasan');
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeRole === 'participant') {
      setActiveTab((prev) => (PARTICIPANT_TABS.includes(prev) ? prev : 'absensi'));
      setSelectedEnrollmentId(null);
    } else {
      setActiveTab((prev) => {
        if (prev === 'tinjauan' && !canReviewAny) return 'ringkasan';
        if (prev === 'pengaturan' && !canManageProgram) return 'ringkasan';
        return prev;
      });
    }
  }, [isAuthenticated, activeRole, canReviewAny, canManageProgram]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const effectiveTab: NavTab =
    activeRole === 'participant' && !PARTICIPANT_TABS.includes(activeTab)
      ? 'absensi'
      : activeTab;

  const handleSelectParticipant = (enrollmentId: string) => {
    setSelectedEnrollmentId(enrollmentId);
    setActiveTab('peserta');
  };

  return (
    <AppShell
      activeTab={effectiveTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
        if (tab !== 'peserta') {
          setSelectedEnrollmentId(null);
        }
      }}
    >
      {effectiveTab === 'ringkasan' && activeRole !== 'participant' && (
        <RingkasanPage
          onNavigate={setActiveTab}
          onSelectParticipant={handleSelectParticipant}
        />
      )}
      {effectiveTab === 'peserta' && activeRole !== 'participant' && (
        <PesertaPage
          selectedEnrollmentId={selectedEnrollmentId}
          onSelectEnrollment={setSelectedEnrollmentId}
        />
      )}
      {effectiveTab === 'absensi' && <AbsensiPage />}
      {effectiveTab === 'progres' && activeRole !== 'participant' && <ProgresPage />}
      {effectiveTab === 'proyek' && <ProyekPage />}
      {effectiveTab === 'tinjauan' && canReviewAny && <TinjauanPage />}
      {effectiveTab === 'laporan' && <LaporanAiPage />}
      {effectiveTab === 'pengaturan' && canManageProgram && <PengaturanPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <PklProvider>
      <MainApp />
    </PklProvider>
  );
}
