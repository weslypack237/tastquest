import "./globals.css";
import { Syne, DM_Sans, IBM_Plex_Mono } from "next/font/google";
const syne=Syne({subsets:["latin"],weight:["600","700"],variable:"--f-syne"});
const dm=DM_Sans({subsets:["latin"],weight:["400","500","600"],variable:"--f-dm"});
const plex=IBM_Plex_Mono({subsets:["latin"],weight:["400","500"],variable:"--f-plex"});
export const metadata={title:"TaskQuest",description:"A calm, gamified to-do list."};
export default function Root({children}:{children:React.ReactNode}){
  return <html lang="en"><body className={`${syne.variable} ${dm.variable} ${plex.variable} font-sans antialiased`}>{children}</body></html>;
}
