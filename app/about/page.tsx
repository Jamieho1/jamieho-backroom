import type {Metadata} from "next";
import {getSections} from "@/lib/sections";
import {Story} from "@/components/story";
import "../page-scale.css";
import "./story.css";

export const revalidate=86400;
export const metadata:Metadata={title:"My story · Jamie Ho"};
export default async function AboutPage(){
 const sections=await getSections();
 return <>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin=""/>
  <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=Inter:wght@400;500;600&display=swap"/>
  <main className="app-page story-page" data-app="story"><div className="desktop-app-content app-page-content story-scroll"><Story about={sections.about} story={sections.story}/></div></main>
 </>;
}
