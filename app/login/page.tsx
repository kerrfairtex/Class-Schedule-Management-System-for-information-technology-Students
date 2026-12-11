import { LoginForm } from '@/components/LoginForm';
import { ORGANIZATION } from '@/lib/domain/constants';

export default function LoginPage() {
  return (
    <LoginForm
      title="Staff sign in"
      subtitle={`For ${ORGANIZATION.shortName} ${ORGANIZATION.departmentCode} administrators and faculty.`}
    />
  );
}
