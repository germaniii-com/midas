import { useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { Select, SelectItem, Button } from '@heroui/react';
import { ArrowDownTrayIcon, KeyIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useTheme } from '../../../hooks/useTheme';
import { usePreferences } from '../../../hooks/usePreferences';
import { exportBinder, type Binder } from '../../../api/binders';
import {
  NUMBER_LOCALE_OPTIONS,
  DATE_FORMAT_OPTIONS,
  FIRST_DAY_OPTIONS,
} from '../../../constants/preferences';
import ThemeSelectorButton from '../../../components/ThemeSelectorButton';
import ChangePasswordModal from '../../../components/ChangePasswordModal';
import DeleteBinderModal from '../../../components/DeleteBinderModal';
import { toastSuccess, toastError, getErrorMessage } from '../../../utils/toast';
import BinderImportModal from '../../home/components/BinderImportModal';
import SyncSection from './SyncSection';

export default function SettingsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { binder } = useOutletContext<{ currency: string; binder: Binder }>();
  const { theme, setTheme } = useTheme();
  const {
    numberLocale,
    dateFormat,
    firstDayOfWeek,
    setNumberLocale,
    setDateFormat,
    setFirstDayOfWeek,
  } = usePreferences();
  const [exporting, setExporting] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  async function handleExport() {
    if (!id) return;
    setExporting(true);
    try {
      const blob = await exportBinder(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `binder-export-${new Date().toISOString().slice(0, 10)}.sql`;
      a.click();
      URL.revokeObjectURL(url);
      toastSuccess('Binder exported successfully');
    } catch (err) {
      toastError(getErrorMessage(err, 'Failed to export'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="flex flex-col gap-4">
        {/* Export */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1">Export Binder</h2>
          <p className="text-sm text-app-muted mb-3">Download all binder data as a SQL file</p>
          <Button
            startContent={<ArrowDownTrayIcon width={18} />}
            onPress={handleExport}
            isLoading={exporting}
          >
            Export Binder
          </Button>
        </section>

        {/* Change password */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1">Change Password</h2>
          <p className="text-sm text-app-muted mb-3">
            Update the password used to unlock this binder
          </p>
          <Button startContent={<KeyIcon width={18} />} onPress={() => setChangePasswordOpen(true)}>
            Change Password
          </Button>
        </section>

        {/* Theme */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1">Theme</h2>
          <p className="text-sm text-app-muted mb-3">Choose a color scheme</p>
          <ThemeSelectorButton theme={theme} onSelect={setTheme} size="md" />
        </section>

        {/* Display value format */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1">Display value format</h2>
          <p className="text-sm text-app-muted mb-3">How numbers are displayed</p>
          <Select
            label="Format"
            variant="flat"
            selectedKeys={[numberLocale]}
            onSelectionChange={(keys) => {
              const val = Array.from(keys)[0];
              if (val) setNumberLocale(String(val) as typeof numberLocale);
            }}
            className="max-w-xs"
          >
            {NUMBER_LOCALE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} textValue={`${opt.label} (${opt.example})`}>
                {opt.label} ({opt.example})
              </SelectItem>
            ))}
          </Select>
        </section>

        {/* Date format */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1">Date format</h2>
          <p className="text-sm text-app-muted mb-3">How dates are displayed</p>
          <Select
            label="Format"
            variant="flat"
            selectedKeys={[dateFormat]}
            onSelectionChange={(keys) => {
              const val = Array.from(keys)[0];
              if (val) setDateFormat(String(val) as typeof dateFormat);
            }}
            className="max-w-xs"
          >
            {DATE_FORMAT_OPTIONS.map((opt) => (
              <SelectItem key={opt.value}>{opt.label}</SelectItem>
            ))}
          </Select>
        </section>

        {/* First day of week */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1">First day of the week</h2>
          <p className="text-sm text-app-muted mb-3">Sets which day starts the week</p>
          <Select
            label="Day"
            variant="flat"
            selectedKeys={[String(firstDayOfWeek)]}
            onSelectionChange={(keys) => {
              const val = Array.from(keys)[0];
              if (val) setFirstDayOfWeek(Number(val) as 0 | 1);
            }}
            className="max-w-xs"
          >
            {FIRST_DAY_OPTIONS.map((opt) => (
              <SelectItem key={String(opt.value)}>{opt.label}</SelectItem>
            ))}
          </Select>
        </section>

        {/* Sync */}
        <SyncSection />

        {/* Danger zone */}
        <section
          className="rounded-xl p-4 transition-all duration-200 hover:shadow-sm border border-danger/30"
          style={{ backgroundColor: 'var(--color-surface-secondary)' }}
        >
          <h2 className="text-lg font-semibold mb-1 text-danger">Delete Binder</h2>
          <p className="text-sm text-app-muted mb-3">
            Permanently delete this binder and all of its accounts, transactions, attachments, and
            settings. This cannot be undone.
          </p>
          <Button
            color="danger"
            variant="flat"
            startContent={<TrashIcon width={18} />}
            onPress={() => setDeleteOpen(true)}
          >
            Delete Binder
          </Button>
        </section>
      </div>

      <BinderImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
      <ChangePasswordModal
        binder={changePasswordOpen ? binder : null}
        onClose={() => setChangePasswordOpen(false)}
      />
      <DeleteBinderModal
        binder={deleteOpen ? binder : null}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => navigate('/')}
      />
    </div>
  );
}
