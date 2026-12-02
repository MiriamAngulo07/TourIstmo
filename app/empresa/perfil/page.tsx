import Link from 'next/link';
import { CompanyShell, buttonClass } from '@/components/company-ui';
import { ProfileForm } from '@/components/company-forms';
import { requireCompany } from '@/lib/companies';
export const dynamic='force-dynamic';
export default async function Page(){const {company}=await requireCompany();return <CompanyShell title="Personaliza tu perfil" description="Administra la información pública y la apariencia de tu empresa."><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{company.nombre} · {company.provincia}</h2><Link href={`/empresas/${company.id}`} className={buttonClass}>Ver página pública</Link></div><ProfileForm company={{
  id: company.id,
  nombre: company.nombre,
  provincia: company.provincia,
  descripcion: company.descripcion,
  contacto_publico: company.contacto_publico,
  tema: company.tema
}}/></CompanyShell>;}
