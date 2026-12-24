export const JOURNEY_ICONS=['graduation-cap','microscope','neural-network','streams-plug','code','heart-hands','rocket','briefcase'] as const;
/** A public.about_photos row; `path` is inside the home-media bucket (the database checks its shape). */
export interface AboutPhoto{id:string;path:string;caption:string;alt:string;sort:number;centre:boolean;public:boolean}
