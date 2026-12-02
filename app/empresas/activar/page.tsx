import { CompanyShell } from '@/components/company-ui';
import { ActivationForm } from '@/components/company-forms';
import { companiesEnabled } from '@/lib/companies';
export const dynamic='force-dynamic';
export default function Page(){return <CompanyShell title="Activa tu cuenta empresarial" description="Introduce el código de un solo uso entregado por administración y establece tu contraseña.">{companiesEnabled()?<ActivationForm/>:<p>La activación aún no está habilitada.</p>}</CompanyShell>;}
