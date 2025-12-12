import { useState, useEffect } from 'react';
import { StatusBar } from '@capacitor/status-bar';
import { App as CapacitorApp } from '@capacitor/app';
import { Filesystem } from '@capacitor/filesystem';
import * as XLSX from 'xlsx';
import { Message } from '@arco-design/web-react';
import Home from './components/Home';
import GridMode from './components/GridMode';
import SelectionMode from './components/SelectionMode';
import ConfirmationModal from './components/ConfirmationModal';

function App() {
  const [count, setCount] = useState(0)
  const [view, setView] = useState('home'); // 'home', 'grid', 'selection'
  const [navParams, setNavParams] = useState({}); // Stores data/filename passed during navigation

  // Global dirty state for unsaved changes
  const [isDirty, setIsDirty] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const hideStatusBar = async () => {
      try {
        await StatusBar.hide();
      } catch (e) {
        console.log('Status bar hide failed - likely running on web', e);
      }
    };
    hideStatusBar();

    // Handle physical back button / browser back
    const handlePopState = (event) => {
      // If a modal is open, we let the modal's own history handler deal with it.
      // We do NOT want to trigger the "Exit with Unsaved Changes" check here.
      if (isModalOpen) {
        return;
      }

      // If there are unsaved changes, intercept the back navigation
      if (isDirty) {
        // Restore history state to prevent navigation (effectively cancelling the back)
        // We push the *current* view back onto the stack
        window.history.pushState({ view: view, params: navParams }, '');
        setShowExitModal(true);
        return;
      }

      const state = event.state;
      if (state && state.view) {
        setView(state.view);
        setNavParams(state.params || {});
      } else {
        // Fallback to home if no state (e.g. initial load or back to start)
        setView('home');
        setNavParams({});
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isDirty, view, navParams, isModalOpen]); // Dependencies updated to capture latest isDirty/view

  // Handle Incoming Intents (Open With...)
  useEffect(() => {
    const handleUrlOpen = async (event) => {
      // event.url contains the file URI (content:// or file://)
      if (!event.url) return;

      try {
        // Read the file content
        // For content:// URIs on Android, Filesystem.readFile might handle it if path is passed correctly
        // But for safe handling, we might need to handle content URIs differently if readFile fails
        // Capacitor Filesystem 6+ supports reading content uris natively if path is the uri

        const fileContent = await Filesystem.readFile({
          path: event.url
        });

        // fileContent.data is base64 string
        const wb = XLSX.read(fileContent.data, { type: 'base64' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 });

        const gridData = data.map(row => {
          return row.map(cell => ({ v: cell, s: {} }));
        });

        // Extract filename from URL (simple fallback)
        const fileName = decodeURIComponent(event.url.split('/').pop());

        // Use a slight delay to ensure App is grounded
        setTimeout(() => {
          handleNavigate('grid', { initialData: gridData, fileName: fileName });
          Message.success(`已打开文件: ${fileName}`);
        }, 500);

      } catch (e) {
        console.error('Failed to open file intent', e);
        Message.error('无法打开文件: ' + e.message);
      }
    };

    CapacitorApp.addListener('appUrlOpen', handleUrlOpen);

    return () => {
      CapacitorApp.removeAllListeners();
    }
  }, []);

  const handleNavigate = (newView, params = {}) => {
    // Push new state specific for the view
    window.history.pushState({ view: newView, params }, '');
    setNavParams(params);
    setView(newView);
    setIsDirty(false); // Reset dirty state on navigation
  };

  const handleConfirmExit = () => {
    setShowExitModal(false);
    setIsDirty(false); // Clear dirty flag so next back works
    window.history.back(); // Trigger back again
  };

  return (
    <div className="h-screen w-full bg-gray-50">
      {view === 'home' && (
        <Home
          onNavigate={handleNavigate}
          setIsModalOpen={setIsModalOpen}
        />
      )}

      {view === 'grid' && (
        <GridMode
          onBack={() => window.history.back()}
          initialData={navParams.initialData}
          initialFileName={navParams.fileName}
          setIsDirty={setIsDirty}
          setIsModalOpen={setIsModalOpen}
        />
      )}

      {view === 'selection' && (
        <SelectionMode
          onBack={() => window.history.back()}
          setIsDirty={setIsDirty}
          setIsModalOpen={setIsModalOpen}
        />
      )}

      <ConfirmationModal
        isOpen={showExitModal}
        onClose={() => setShowExitModal(false)}
        onConfirm={handleConfirmExit}
        title="未保存退出"
        message="您还没有导出当前数据，退出后所有内容将丢失。确定要离开吗？"
      />
    </div>
  );
}

export default App;
