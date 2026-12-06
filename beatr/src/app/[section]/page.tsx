import {notFound,redirect} from 'next/navigation';
import {getCatalog} from '@/server/catalog';
import {Explore} from '@/components/Explore';
export default async function CatalogPage({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){const{section}=await params;if(section==='login')redirect('/entrar');const types:Record<string,string>={artistas:'artists',locais:'venues',eventos:'events',buscar:'all'};if(!types[section])notFound();const query=await searchParams;const initial=Object.fromEntries(Object.entries(query).filter((entry):entry is [string,string]=>typeof entry[1]==='string'));return <Explore catalog={await getCatalog()} type={types[section]} initial={initial}/>;}
