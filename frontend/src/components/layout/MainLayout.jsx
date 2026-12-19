import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import ToastBanner from '../common/ToastBanner';
import ForcePasswordModal from '../auth/ForcePasswordModal';
import { MotionPage } from '../motion/MotionPrimitives';
import { useWorkspace } from '../../context/WorkspaceContext';
import { PREVIEW_BANNER_NOTICE } from '../../data/previewData';

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [openMobile, setOpenMobile] = useState(false);
  const location = useLocation();
  const { job360Config, backendConnected } = useWorkspace();

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--lwd-bg)' }}>
      <Sidebar
        collapsed={collapsed}
        openMobile={openMobile}
        onCloseMobile={() => setOpenMobile(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Navbar
          onToggleSidebar={() => setCollapsed((c) => !c)}
          onOpenMobile={() => setOpenMobile(true)}
        />

        <main className="flex-1 p-4 lg:p-6 max-w-[1480px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <MotionPage key={location.pathname}>
              <Outlet />
            </MotionPage>
          </AnimatePresence>
          <p className="mt-6 text-[11px] text-center opacity-75" style={{ color: 'var(--lwd-text-muted)' }}>
            {backendConnected
              ? `Connected to MongoDB (lwd_database) • ${job360Config.connected ? 'Job360 Live API' : 'Job360 Sandbox Mode'}`
              : PREVIEW_BANNER_NOTICE}
          </p>
        </main>
      </div>

      <ToastBanner />
      <ForcePasswordModal />
    </div>
  );
}
