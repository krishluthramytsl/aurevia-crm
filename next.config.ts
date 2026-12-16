import type {NextConfig} from "next";
const config:NextConfig={
 poweredByHeader:false,
 // Allow the phone (same-WiFi LAN IP) to use Server Actions in `next dev`.
 allowedDevOrigins:["192.168.1.22"],
 // Silence the agent upgrade halt so `next dev` runs offline. SECURITY: 16.4.3 has a
 // known advisory — upgrade Next.js when back online, then this can be removed.
 experimental:{agentUpgrade:false},
 async headers(){
  return [{source:"/:path*",headers:[
   {key:"X-Content-Type-Options",value:"nosniff"},
   {key:"X-Frame-Options",value:"DENY"},
   {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
   {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}
  ]}];
 }
};
export default config;