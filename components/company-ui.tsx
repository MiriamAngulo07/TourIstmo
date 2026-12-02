import type { ReactNode } from 'react';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Footer } from '@/components/footer';
export const buttonClass='inline-flex items-center justify-center rounded-full bg-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50';
export const inputClass='mt-1 w-full rounded-xl border border-border bg-white px-3 py-3 text-navy focus:outline-orange';
export function CompanyShell({title,description,children}:{title:string;description?:string;children:ReactNode}){
 return <><Navbar/><main className="mx-auto max-w-5xl px-4 py-12 sm:px-8"><div className="mb-8 rounded-2xl bg-navy p-7 text-white sm:p-10"><p className="mb-2 text-sm font-semibold text-[#B9D5CC]">TourIstmo · Empresas</p><h1 className="font-display text-3xl font-bold sm:text-4xl">{title}</h1>{description&&<p className="mt-3 max-w-2xl text-white/85">{description}</p>}</div>{children}<Link href="/empresas" className="mt-8 inline-block font-semibold text-teal-text">← Directorio de empresas</Link></main><Footer/></>;
}
