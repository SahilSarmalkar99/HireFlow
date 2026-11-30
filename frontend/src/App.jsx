import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Apply from "./pages/Apply";
import { AuthProvider, useAuth } from "./auth";
function Private({children}) { const {user, loading}=useAuth(); if(loading)return <div className="p-10 text-center">Loading…</div>; return user?children:<Navigate to="/login" replace/>; }
export default function App(){return <AuthProvider><Routes><Route path="/login" element={<Login/>}/><Route path="/apply/:jobId" element={<Apply/>}/><Route path="/" element={<Private><Dashboard/></Private>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></AuthProvider>}
