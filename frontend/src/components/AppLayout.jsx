import Sidebar from "./Sidebar";
export default function AppLayout({ children }) {
  return <div className="min-h-screen flex bg-[#f7f8fc]"><Sidebar/><main className="min-w-0 flex-1 p-5 md:p-8"><div className="max-w-7xl mx-auto">{children}</div></main></div>;
}
