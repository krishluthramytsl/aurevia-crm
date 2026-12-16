import "server-only";
import {createServerClient} from "@supabase/ssr";
import {cookies} from "next/headers";
export function config(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url || !key) throw new Error("Supabase is not configured");
 return {url,key};
}
export async function database(){
 const {url,key}=config();
 const jar=await cookies();
 return createServerClient(url,key,{cookies:{
  getAll:()=>jar.getAll(),
  setAll(values){try{for(const {name,value,options} of values) jar.set(name,value,options);}catch{/* Proxy refreshes sessions for Server Components. */}}
 }});
}