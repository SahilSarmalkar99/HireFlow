import { createContext, useContext, useEffect, useState } from "react";
import api from "./api";
const Ctx=createContext(null);
export function AuthProvider({children}){
 const [user,setUser]=useState(null),[loading,setLoading]=useState(true);
 useEffect(()=>{try{const raw=localStorage.getItem("hireflow_user");if(raw)setUser(JSON.parse(raw));}catch{localStorage.removeItem("hireflow_user");localStorage.removeItem("hireflow_token");}finally{setLoading(false)}},[]);
 async function login(email,password){const {data}=await api.post("/auth/login",{email,password});localStorage.setItem("hireflow_token",data.token);localStorage.setItem("hireflow_user",JSON.stringify(data.user));setUser(data.user)}
 function logout(){localStorage.removeItem("hireflow_token");localStorage.removeItem("hireflow_user");setUser(null)}
 return <Ctx.Provider value={{user,loading,login,logout}}>{children}</Ctx.Provider>
}
export const useAuth=()=>useContext(Ctx);
