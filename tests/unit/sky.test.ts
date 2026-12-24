import {describe,expect,it} from 'vitest';
import {skyAt,SKY_BOOT} from '@/components/sky';
const at=(h:number,m=0)=>new Date(2026,0,5,h,m);
describe('sky',()=>{
 it('is day from 07:00 up to 19:00 on the visitor clock',()=>{
  expect([at(6,59),at(7),at(12),at(18,59),at(19),at(0)].map(skyAt)).toEqual(['night','day','day','day','night','night']);
 });
 it('uses the same hours in the script that runs before paint',()=>{
  for(let h=0;h<24;h++){
   const root={dataset:{} as Record<string,string>};
   new Function('document','Date',SKY_BOOT)({documentElement:root},class{getHours(){return h}});
   expect(root.dataset.sky).toBe(skyAt(at(h)));
  }
 });
});
