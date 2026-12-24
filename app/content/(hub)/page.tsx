import type {Metadata} from 'next';
import {getHubData} from '@/lib/content-hub-data';
import {visibleSeries} from '@/lib/content-hub';
import {LatestView} from '@/components/content/latest';

export const revalidate=3600;
export const metadata:Metadata={title:'Content · Jamie Ho',description:'Complete content of every post: articles from Instagram and YouTube, series and free guides on AI, career, productivity and building in public.'};
export default async function ContentPage(){
 const data=await getHubData();
 return <LatestView posts={data.posts} series={visibleSeries(data.series,data.posts,data.guides)} guide={data.guides[0]??null}/>;
}
