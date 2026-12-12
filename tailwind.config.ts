import type { Config } from "tailwindcss";
export default { content:["./app/**/*.{ts,tsx}","./components/**/*.{ts,tsx}"],
theme:{extend:{colors:{bg:"#E9E9E7",ink:"#171717",mute:"#777777",dark:"#202020",soft:"#F2F2F0",sage:"#7C927F",ochre:"#B18A4A",brick:"#A65F5F"},
fontFamily:{display:["var(--f-syne)"],sans:["var(--f-dm)"],mono:["var(--f-plex)"]},borderRadius:{xl2:"28px"}}},plugins:[]} satisfies Config;
