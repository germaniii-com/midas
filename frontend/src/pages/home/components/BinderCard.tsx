import {
  Button,
  Card,
  CardBody,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownTrigger,
} from '@heroui/react';
import {
  EllipsisVerticalIcon,
  KeyIcon,
  LockClosedIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import type { Binder } from '../../../api/binders';

interface BinderCardProps {
  binder: Binder;
  onPress: () => void;
  onChangePassword: () => void;
  onDelete: () => void;
}

export default function BinderCard({
  binder,
  onPress,
  onChangePassword,
  onDelete,
}: BinderCardProps) {
  return (
    <Card className="w-full min-h-[120px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <CardBody className="flex flex-row items-center gap-1 p-5">
        <button type="button" onClick={onPress} className="flex-1 min-w-0 text-left cursor-pointer">
          <div className="flex items-center gap-2 mb-1">
            <LockClosedIcon width={16} className="text-app-muted shrink-0" />
            <span className="font-semibold text-base truncate">{binder.name}</span>
          </div>
          {binder.description && (
            <p className="text-sm text-app-muted mt-1 break-words">{binder.description}</p>
          )}
        </button>
        <Dropdown placement="bottom-end">
          <DropdownTrigger>
            <Button
              isIconOnly
              variant="light"
              size="sm"
              aria-label={`${binder.name} actions`}
              className="text-app-muted min-w-0 h-auto p-1.5 shrink-0"
            >
              <EllipsisVerticalIcon width={18} />
            </Button>
          </DropdownTrigger>
          <DropdownMenu
            aria-label="Binder actions"
            onAction={(key) => {
              if (key === 'change-password') onChangePassword();
              else if (key === 'delete') onDelete();
            }}
          >
            <DropdownItem
              key="change-password"
              startContent={<KeyIcon width={16} className="text-app-muted" />}
            >
              Change Password
            </DropdownItem>
            <DropdownItem
              key="delete"
              className="text-danger"
              startContent={<TrashIcon width={16} />}
            >
              Delete Binder
            </DropdownItem>
          </DropdownMenu>
        </Dropdown>
      </CardBody>
    </Card>
  );
}
