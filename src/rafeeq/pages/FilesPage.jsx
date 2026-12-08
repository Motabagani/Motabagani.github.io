import { FilesScreen } from '../screens/Files.jsx';
import { goBack, backLabel } from '../lib/nav.js';
import { useRafeeq } from '../RafeeqContext.jsx';

export default function FilesPage() {
  const { t, lang, docs, userDocuments, openDocumentFile, retryPendingDocs, openAttachment } = useRafeeq();
  return (
    <FilesScreen
      t={t} lang={lang} docs={docs}
      userDocs={userDocuments}
      onOpenAttachment={openAttachment}
      onOpenFile={openDocumentFile}
      onRetry={() => retryPendingDocs()}
      onHome={() => goBack(lang, '')}
      backLabel={backLabel(lang, t, '')}
    />
  );
}
