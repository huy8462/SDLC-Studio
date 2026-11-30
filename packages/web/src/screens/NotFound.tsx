/** Đường dẫn không có màn hình nào. */
import { Button } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { useSession } from '../api/endpoints.js';
import { AppShell, Screen } from '../components/AppShell.js';
import { EmptyState } from '../components/DataState.js';

export function NotFound() {
  const { t } = useTranslation();
  const session = useSession();
  return (
    <AppShell user={session.data?.user}>
      <Screen scr="NOT-FOUND" state="empty" narrow>
        <EmptyState
          title={t('app.notFound')}
          action={
            <Button component={Link} to="/projects" variant="default">
              {t('app.backToProjects')}
            </Button>
          }
        />
      </Screen>
    </AppShell>
  );
}
