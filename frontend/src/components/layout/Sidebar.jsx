import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { 
  MdOutlineSpaceDashboard, 
  MdChevronRight, 
  MdClose, 
  MdOutlineSettings, 
  MdOutlineGavel 
} from "react-icons/md";
import { 
  FiUsers, 
  FiTruck, 
  FiBox, 
  FiLayers, 
  FiTrendingUp, 
  FiShield, 
  FiPackage, 
  FiCheckSquare, 
  FiFileText, 
  FiHeart, 
  FiDollarSign, 
  FiCalendar, 
  FiAward, 
  FiGrid, 
  FiBarChart2, 
  FiCheckCircle, 
  FiFilePlus, 
  FiDatabase 
} from "react-icons/fi";
import { RiBuilding2Line } from "react-icons/ri";
import { IoMdDocument } from "react-icons/io";
import { TbReportAnalytics } from "react-icons/tb";

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const [expandedMenus, setExpandedMenus] = useState({});

  const menuItems = [
    { name: 'Dashboard', icon: <MdOutlineSpaceDashboard />, path: '/user-dashboard' },
    { name: 'Business Profile', icon: <RiBuilding2Line />, path: '/data-entry/business-profile' },
    { name: 'Finance', icon: <TbReportAnalytics />, path: '/FinacleReport' },
    { name: 'Customer Master', icon: <FiUsers />, path: '/customer-master' },
    { name: 'Supplier', icon: <FiTruck />, path: '/supplier-dashboard' },
    {
      name: 'Operations',
      icon: <MdOutlineSettings />,
      submenu: [
        { name: 'Operations Dashboard', icon: <MdOutlineSpaceDashboard />, path: '/operations-dashboard' },
        { name: 'Delivery Management', icon: <FiTruck />, path: '/delivery-management' },
        { name: 'Quality Management', icon: <FiShield />, path: '/quality-management' },
        { name: 'Production Management', icon: <FiPackage />, path: '/production-management' },
        { name: 'Inventory & Supply Management', icon: <FiBox />, path: '/inventory-supply-management' }
      ]
    },
    {
      name: 'Raw Materials',
      icon: <FiLayers />,
      submenu: [
        { name: 'Raw Materials Master', icon: <FiDatabase />, path: '/raw-material-master' },
        // { name: 'Raw Material Inventory', icon: <FiBox />, path: '/raw-material-inventory' },
        // { name: 'Product Master', icon: <FiGrid />, path: '/product-master' }
      ]
    },
    {
      name: 'Delivery & Performance',
      icon: <FiTrendingUp />,
      submenu: [
        { name: 'Delivery & Performance Dashboard', icon: <FiBarChart2 />, path: '/delivery-performance-dashboard' },
        { name: 'OEM Readiness Management', icon: <FiCheckCircle />, path: '/oem-readiness-management' }
      ]
    },
    { name: 'Quality Control', icon: <FiShield />, path: '/quality-control-dashboard' },
    { name: 'Inventory & Supply Chain', icon: <FiBox />, path: '/inventory-supply-dashboard' },
    {
      name: 'Compliance',
      icon: <MdOutlineGavel />,
      submenu: [
        { name: 'Dashboard', icon: <MdOutlineSpaceDashboard />, path: '/compliance-dashboard' },
        { name: 'Compliance Filing', icon: <FiFilePlus />, path: '/pf-filing-form' },
        { name: 'PF Filing', icon: <FiFileText />, path: '/gst-filing-form' },
        { name: 'ESI Filing', icon: <FiHeart />, path: '/esi-filing-form' },
        { name: 'TDS Filing', icon: <FiDollarSign />, path: '/tds-filing-form' },
        { name: 'TDS Quarterly Filing', icon: <FiCalendar />, path: '/tds-quarterly-filing-form' },
        { name: 'Compliance & Licenses', icon: <FiAward />, path: '/compliance-licenses' }
      ]
    },
  ];

  const toggleMenu = (menuName) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuName]: !prev[menuName]
    }));
  };

  // Automatically expand the submenu if the current route is inside it
  useEffect(() => {
    const newExpanded = {};
    menuItems.forEach((item) => {
      if (item.submenu) {
        const isChildActive = item.submenu.some(
          (sub) => location.pathname === sub.path || location.pathname.startsWith(sub.path)
        );
        if (isChildActive) newExpanded[item.name] = true;
      }
    });
    setExpandedMenus(prev => ({ ...prev, ...newExpanded }));
  }, [location.pathname]);

  const isMenuActive = (item) => {
    if (item.submenu) {
      return item.submenu.some((subitem) => location.pathname === subitem.path);
    }
    return location.pathname === item.path || (item.path !== '/user-dashboard' && location.pathname.startsWith(item.path));
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300" 
          onClick={onClose} 
        />
      )}

      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-slate-300 transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex h-screen flex-col border-r border-slate-800/80 shadow-xl ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Logo Section */}
        <div className="flex items-center justify-between h-20 px-6 border-b border-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-teal-900/50">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">TECHTUM</h1>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">SME System</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors">
            <MdClose className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation - With Custom Scrollbar */}
        <nav 
          className="flex-1 overflow-y-auto py-4 px-3 
          [&::-webkit-scrollbar]:w-1.5 
          [&::-webkit-scrollbar-track]:bg-transparent 
          [&::-webkit-scrollbar-thumb]:bg-slate-700 
          [&::-webkit-scrollbar-thumb]:rounded-full 
          hover:[&::-webkit-scrollbar-thumb]:bg-slate-600"
        >
          <p className="px-3 mb-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider">Main Menu</p>
          
          <div className="space-y-1">
            {menuItems.map((item) => (
              <div key={item.name}>
                {item.submenu ? (
                  <>
                    <button
                      onClick={() => toggleMenu(item.name)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group ${
                        isMenuActive(item)
                          ? 'bg-slate-800/60 text-white'
                          : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-lg transition-colors ${isMenuActive(item) ? 'text-teal-400' : 'text-slate-500 group-hover:text-slate-300'}`}>
                          {item.icon}
                        </span>
                        <span>{item.name}</span>
                      </div>
                      <MdChevronRight className={`transform transition-transform duration-300 text-lg ${expandedMenus[item.name] ? 'rotate-90' : ''} ${isMenuActive(item) ? 'text-teal-400' : 'text-slate-600'}`} />
                    </button>
                    
                    <div className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedMenus[item.name] ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}>
                      <div className="ml-5 mt-1 space-y-1 border-l border-slate-700/80 pl-4 py-1">
                        {item.submenu.map((subitem) => (
                          <Link
                            key={subitem.name}
                            to={subitem.path}
                            onClick={onClose}
                            className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-all duration-200 relative ${
                              location.pathname === subitem.path
                                ? 'text-teal-300 font-medium bg-teal-500/5'
                                : 'text-slate-500 hover:text-slate-200 hover:bg-slate-800/40'
                            }`}
                          >
                            {location.pathname === subitem.path && (
                              <span className="absolute -left-[19px] top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-teal-400"></span>
                            )}
                            {subitem.icon && <span className="text-base">{subitem.icon}</span>}
                            <span className="truncate">{subitem.name}</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <Link
                    to={item.path}
                    onClick={onClose}
                    className={`relative flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group ${
                      isMenuActive(item) 
                        ? 'text-white bg-slate-800/60' 
                        : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-100'
                    }`}
                  >
                    {isMenuActive(item) && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 rounded-r-full bg-gradient-to-b from-teal-400 to-emerald-500"></div>
                    )}
                    
                    <div className="flex items-center gap-3">
                      <span className={`text-lg transition-colors ${
                        isMenuActive(item) 
                          ? 'text-teal-400' 
                          : 'text-slate-500 group-hover:text-slate-300'
                      }`}>
                        {item.icon}
                      </span>
                      <span className={isMenuActive(item) ? 'text-white' : ''}>{item.name}</span>
                    </div>
                  </Link>
                )}
              </div>
            ))}
          </div>
        </nav>

        {/* Footer / User Profile Area */}
        <div className="shrink-0 p-4 border-t border-slate-800/80">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/50 transition-colors cursor-pointer">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-sm font-bold text-white border border-slate-600">
              U
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">User Name</p>
              <p className="text-xs text-slate-500 truncate">admin@techtum.com</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;