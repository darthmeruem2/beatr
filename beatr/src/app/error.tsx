'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <div className="container product-page"><h1>Não conseguimos carregar esta página.</h1><p>Tente novamente em alguns instantes.</p><button className="button" onClick={reset}>Tentar novamente</button></div>;}
