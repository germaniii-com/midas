import bcrypt from 'bcrypt';
import { eq, and, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { budgetBinders, transactionAttachments } from '../db/schema.js';
import { storage } from '../storage/index.js';

export interface Binder {
  id: string;
  name: string;
  description: string | null;
  currency: string | null;
}

export interface BinderCredential {
  password?: string;
  serverPassword?: string;
}

export interface ChangeBinderPasswordInput extends BinderCredential {
  newPassword: string;
}

/**
 * Authorizes an action against a binder. The credential can be the binder's
 * own password or, as a "forgot password" fallback, the server password
 * (process.env.SERVER_PASSWORD). If both are provided, the server password
 * takes precedence.
 */
async function authorizeBinder(
  binder: typeof budgetBinders.$inferSelect,
  credential: BinderCredential,
  invalidPasswordMessage = 'Invalid binder password',
): Promise<void> {
  if (credential.serverPassword !== undefined) {
    const expected = process.env.SERVER_PASSWORD;
    if (!expected) {
      throw new Error('Server password is not configured');
    }
    if (credential.serverPassword !== expected) {
      throw new Error('Invalid server password');
    }
    return;
  }

  if (!credential.password) {
    throw new Error('Password is required');
  }

  const valid = await bcrypt.compare(credential.password, binder.passwordHash);
  if (!valid) {
    throw new Error(invalidPasswordMessage);
  }
}

export interface CreateBinderInput {
  name: string;
  password: string;
  description?: string;
  currency?: string;
}

export interface UpdateBinderInput {
  name?: string;
  currency?: string;
}

export async function listBinders(): Promise<Binder[]> {
  return db
    .select({
      id: budgetBinders.id,
      name: budgetBinders.name,
      description: budgetBinders.description,
      currency: budgetBinders.currency,
    })
    .from(budgetBinders)
    .orderBy(budgetBinders.createdAt);
}

export async function getBinder(id: string): Promise<Binder | null> {
  const [binder] = await db
    .select({
      id: budgetBinders.id,
      name: budgetBinders.name,
      description: budgetBinders.description,
      currency: budgetBinders.currency,
    })
    .from(budgetBinders)
    .where(eq(budgetBinders.id, id));
  return binder ?? null;
}

export async function createBinder(input: CreateBinderInput): Promise<Binder> {
  const { name, password, description, currency } = input;

  const [existing] = await db
    .select({ id: budgetBinders.id })
    .from(budgetBinders)
    .where(sql`LOWER(${budgetBinders.name}) = LOWER(${name.trim()})`)
    .limit(1);

  if (existing) {
    throw new Error('A binder with this name already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [binder] = await db
    .insert(budgetBinders)
    .values({
      name: name.trim(),
      passwordHash,
      description: description ?? null,
      currency: currency ?? 'USD',
    })
    .returning({
      id: budgetBinders.id,
      name: budgetBinders.name,
      description: budgetBinders.description,
      currency: budgetBinders.currency,
    });

  return binder;
}

export async function updateBinder(id: string, input: UpdateBinderInput): Promise<Binder> {
  const updates: Partial<typeof budgetBinders.$inferInsert> = {};

  if (input.name !== undefined) {
    if (!input.name.trim()) {
      throw new Error('Name cannot be empty');
    }
    const [existing] = await db
      .select({ id: budgetBinders.id })
      .from(budgetBinders)
      .where(
        and(
          sql`LOWER(${budgetBinders.name}) = LOWER(${input.name.trim()})`,
          sql`${budgetBinders.id} != ${id}`,
        ),
      )
      .limit(1);
    if (existing) {
      throw new Error('A binder with this name already exists');
    }
    updates.name = input.name.trim();
  }

  if (input.currency !== undefined) {
    updates.currency = input.currency;
  }

  const [binder] = await db
    .update(budgetBinders)
    .set(updates)
    .where(eq(budgetBinders.id, id))
    .returning({
      id: budgetBinders.id,
      name: budgetBinders.name,
      description: budgetBinders.description,
      currency: budgetBinders.currency,
    });

  if (!binder) {
    throw new Error('Binder not found');
  }

  return binder;
}

export async function loginBinder(
  name: string,
  credential: BinderCredential,
): Promise<{ id: string; name: string }> {
  const [binder] = await db.select().from(budgetBinders).where(eq(budgetBinders.name, name));

  if (!binder) {
    throw new Error('Invalid name or password');
  }

  await authorizeBinder(binder, credential, 'Invalid name or password');

  return { id: binder.id, name: binder.name };
}

export async function changeBinderPassword(
  id: string,
  input: ChangeBinderPasswordInput,
): Promise<void> {
  const { newPassword, ...credential } = input;

  const [binder] = await db.select().from(budgetBinders).where(eq(budgetBinders.id, id)).limit(1);
  if (!binder) {
    throw new Error('Binder not found');
  }

  await authorizeBinder(binder, credential);

  if (!newPassword || !newPassword.trim()) {
    throw new Error('New password is required');
  }

  const sameAsCurrent = await bcrypt.compare(newPassword, binder.passwordHash);
  if (sameAsCurrent) {
    throw new Error('New password must be different from current password');
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db
    .update(budgetBinders)
    .set({ passwordHash, updatedAt: new Date().toISOString() })
    .where(eq(budgetBinders.id, id));
}

export async function deleteBinder(id: string, credential: BinderCredential): Promise<void> {
  const [binder] = await db.select().from(budgetBinders).where(eq(budgetBinders.id, id)).limit(1);
  if (!binder) {
    throw new Error('Binder not found');
  }

  await authorizeBinder(binder, credential);

  // Best-effort cleanup of attachment files. Rows cascade-delete with the
  // binder, but the underlying files in storage must be removed explicitly.
  const attachments = await db
    .select({ objectName: transactionAttachments.objectName })
    .from(transactionAttachments)
    .where(eq(transactionAttachments.binderId, id));

  for (const attachment of attachments) {
    try {
      await storage.deleteFile(attachment.objectName);
    } catch (err) {
      console.error(`Failed to delete attachment file ${attachment.objectName}:`, err);
    }
  }

  await db.delete(budgetBinders).where(eq(budgetBinders.id, id));
}
