import { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

const Layout = ({ children, title = "Dashboard Overview" }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 antialiased">
      
      {/* 
        Sidebar Component 
        It now handles its own mobile overlay, so we don't need a duplicate one here.
      */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* 
        Main Content Area 
        lg:pl-72 perfectly matches the w-72 width of the new sidebar.
      */}
      <div className="lg:pl-72 flex flex-col flex-1 min-h-screen">
        
        {/* Header */}
        <Header onMenuClick={() => setSidebarOpen(true)} title={title} />

        {/* Main Content Area with responsive padding */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 transition-all duration-300">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;