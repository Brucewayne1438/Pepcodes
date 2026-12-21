import { ContentList } from './Posts.jsx';

export default function Pages() {
  return (
    <ContentList
      title="Pages"
      endpoint="/api/admin/pages"
      base="/admin/pages"
      publicPath={(s) => `/${s}`}
      newLabel="New page"
    />
  );
}
