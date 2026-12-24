import {it,expect} from 'vitest';
import {publicAboutPhotos,publicJourneyStops} from '@/lib/home-content';
import type {AboutPhoto} from '@/lib/home-content-schema';
import type {ExperienceRow} from '@/lib/experience';
const photo=(id:string,extra:Partial<AboutPhoto>={}):AboutPhoto=>({id,path:'synthetic.png',caption:'Synthetic',alt:'Synthetic photo',sort:0,centre:false,public:true,...extra});
const item=(id:string,dates:string,sort=0):ExperienceRow=>({id,kind:'role',title:'Synthetic role',org:'Fixture',dates,sort,location:'',summary:'',public:true,show_on_journey:true,journey_icon:'briefcase',experience_bullets:Array.from({length:6},(_,i)=>({id:String(i),text:`Synthetic bullet ${i}`,sort:5-i,public:i!==5}))});
it('public photos sort centre first then sort and never leak hidden rows or mutate snapshots',()=>{
 const rows=[photo('b',{sort:2}),photo('a',{sort:3,centre:true}),photo('c',{sort:1}),photo('hidden',{public:false})];const before=structuredClone(rows);
 expect(publicAboutPhotos(rows).map(r=>r.id)).toEqual(['a','c','b']);expect(rows).toEqual(before);
});
it('journey stops order by sort ascending (not dates), tie by id, filter hidden/off rows and limit public bullets to three',()=>{
 const rows=[item('new','2024 – Present',2),item('early','Sep 2020 – 2024',0),item('older','Jan 2020 – 2022',1),item('tie','2024',1),{...item('hidden','2018'),public:false},{...item('off','2017'),show_on_journey:false},item('undated','',7)];const before=structuredClone(rows);
 const stops=publicJourneyStops(rows);expect(stops.map(r=>r.id)).toEqual(['early','older','tie','new','undated']);expect(stops[0].experience_bullets?.map(b=>b.id)).toEqual(['4','3','2']);expect(rows).toEqual(before);
});
it('dial stops follow the experience stop order set through sort: Imperial, Global Relay, KOLN3D',()=>{
 const named=(id:string,org:string,dates:string,sort:number)=>({...item(id,dates,sort),org});
 const rows=[named('koln','KOLN3D','Jun 2023 – Sep 2023',30),named('gr','Global Relay','Sep 2024 – Present',20),named('imperial','Imperial College London','Oct 2020 – Jun 2024',10)];
 expect(publicJourneyStops(rows).map(r=>r.org)).toEqual(['Imperial College London','Global Relay','KOLN3D']);
});
