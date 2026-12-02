import { CompanyShell } from '@/components/company-ui';
import { InterestForm } from '@/components/company-forms';
import { companiesEnabled } from '@/lib/companies';
export const dynamic='force-dynamic';
export default function Page(){return <CompanyShell title="Únete a TourIstmo" description="Cuéntanos sobre tu empresa. Nuestro equipo revisará tu solicitud antes de habilitar tu cuenta.">{companiesEnabled()?<InterestForm/>:<p>Las solicitudes aún no están habilitadas.</p>}</CompanyShell>;}
