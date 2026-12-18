import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Card, CardBody, Spinner } from '@heroui/react';
import { PlusIcon } from '@heroicons/react/24/outline';
import { getTags, type Tag } from '../../../api/tags';
import { useTheme } from '../../../hooks/useTheme';
import { useDebouncedValue } from '../../../hooks/useDebouncedValue';
import { getErrorMessage } from '../../../utils/toast';
import { ErrorMessage } from '../../../components/ErrorMessage';
import { SearchInput } from '../../../components/SearchInput';

export default function TagsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const trimmedSearch = useDebouncedValue(search, 250).trim();
  const requestSeq = useRef(0);

  async function fetchTags() {
    if (!id) return;
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const data = await getTags(id, trimmedSearch || undefined);
      if (seq !== requestSeq.current) return;
      setTags(data);
      setError('');
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(getErrorMessage(err, 'Failed to load tags'));
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }

  useEffect(() => {
    fetchTags();
  }, [id, trimmedSearch]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Tags</h1>
        <Button
          color="primary"
          onPress={() => navigate(`/binders/${id}/tags/create`)}
          startContent={<PlusIcon width={18} />}
        >
          Add Tag
        </Button>
      </div>

      <SearchInput
        value={search}
        onValueChange={setSearch}
        placeholder="Search tags…"
        ariaLabel="Search tags"
        className="mb-4 w-full sm:max-w-sm"
      />

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchTags} />
      ) : tags.length === 0 ? (
        trimmedSearch ? (
          <div className="text-center py-16 animate-fade-in-up">
            <p className="text-app-muted text-lg mb-2">No tags match &quot;{trimmedSearch}&quot;</p>
            <p className="text-app-muted text-sm mb-4">Try a different search term.</p>
            <Button variant="light" onPress={() => setSearch('')}>
              Clear search
            </Button>
          </div>
        ) : (
          <div className="text-center py-16 animate-fade-in-up">
            <p className="text-app-muted text-lg mb-2">No tags yet</p>
            <p className="text-app-muted text-sm">
              Create your first tag to organize your accounts.
            </p>
          </div>
        )
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tags.map((tag, i) => (
            <Card
              key={tag.id}
              className="bg-surface-secondary transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] animate-fade-in-up animate-fill-both"
              style={{ animationDelay: `${i * 50}ms` }}
              isPressable
              onPress={() => navigate(`/binders/${id}/tags/${tag.id}`)}
            >
              <CardBody className="flex flex-row items-center gap-3">
                <div
                  className="h-4 w-4 shrink-0 rounded-full"
                  style={{ backgroundColor: tag.color || '#3B82F6' }}
                />
                <span className="flex-1 truncate text-sm font-medium">{tag.name}</span>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
