'use client';
import {useState} from 'react';
export function Gallery({images,name}:{images:string[];name:string}){const[index,setIndex]=useState(0);if(!images.length)return null;return <div className="venue-gallery"><img src={images[index]} alt={`${name}, foto ${index+1} de ${images.length}`}/>{images.length>1&&<><button className="icon-button gallery-next" aria-label="Próxima foto do local" onClick={()=>setIndex((index+1)%images.length)}>→</button><div className="gallery-dots" aria-live="polite">{index+1} / {images.length}</div></>}</div>;}
