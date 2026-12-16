import {createClient} from "@supabase/supabase-js";
import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {config} from "@/lib/supabase";
const input=z.object({name:z.string().trim().min(1).max(120),email:z.string().trim().email().max(254).toLowerCase(),message:z.string().trim().min(1).max(2000),service:z.string().regex(/^[a-z0-9-]*$/).max(70)});
export async function POST(request:NextRequest){
 const result=(status:string)=>NextResponse.redirect(new URL("/contact?status="+status,request.url),303);
 if(request.headers.get("origin")!==request.nextUrl.origin ||
  !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") ||
  !request.body) return result("error");
 const reader=request.body.getReader();
 const decoder=new TextDecoder();
 let bytes=0,body="";
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done) break;
   bytes+=value.byteLength;
   if(bytes>12288){await reader.cancel();return result("error");}
   body+=decoder.decode(value,{stream:true});
  }
  const parsed=input.safeParse(Object.fromEntries(new URLSearchParams(body+decoder.decode())));
  const secret=process.env.SUPABASE_SECRET_KEY;
  if(!parsed.success || !secret) return result("error");
  const {url}=config();
  const db=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {name,email,message,service}=parsed.data;
  const {error}=await db.rpc("submit_inquiry",{p_name:name,p_email:email,p_message:message,p_service:service||null});
  return result(error?"error":"sent");
 }catch{return result("error");}
}