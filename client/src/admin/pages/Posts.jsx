import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/useFetch.js';
import { api } from '../../lib/api.js';
import { fmtDate } from '../../lib/util.js';
import { TopBar, useToast } from '../ui.jsx';

/** Shared list screen for guides and static pages. */
export function ContentList({ title, endpoint, base, publicPath, newLabel }) {
  const { data, reload } = useFetch(endpoint);
  const toast = useToast();

  const remove = async (p) => {
    if (!confirm(`Delete “${p.title}”? This cannot be undone.`)) return;
    await api.del(`${endpoint}/${p._id}`);
    toast('Deleted');
    reload();
  };

  return (
    <>
      <TopBar title={title}>
        <Link to={`${base}/new`} className="abtn abtn-primary">{newLabel}</Link>
      </TopBar>
      <div className="adm-body">
        <div className="acard atable-wrap">
          <table className="atable">
            <thead>
              <tr><th>Title</th><th>Status</th><th>Updated</th><th /></tr>
            </thead>
            <tbody>
              {(data || []).map((p) => (
                <tr key={p._id}>
                  <td>
                    <div className="name">
                      <div>
                        <Link to={`${base}/${p._id}`}>{p.title}</Link>
                        <div className="sub">{publicPath(p.slug)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`pill ${p.published ? 'pill-on' : ''}`}><span className="dot" />{p.published ? 'Published' : 'Draft'}</span>
                  </td>
                  <td className="muted-sm">{fmtDate(p.updatedAt)}</td>
                  <td className="actions">
                    <a className="abtn abtn-sm abtn-ghost" href={publicPath(p.slug)} target="_blank" rel="noopener">View</a>
                    <Link className="abtn abtn-sm" to={`${base}/${p._id}`}>Edit</Link>
                    <button className="abtn abtn-sm abtn-ghost abtn-danger" onClick={() => remove(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {data && !data.length && <div className="list-empty">Nothing here yet.</div>}
        </div>
      </div>
    </>
  );
}

export default function Posts() {
  return (
    <ContentList
      title="Guides"
      endpoint="/api/admin/posts"
      base="/admin/guides"
      publicPath={(s) => `/guides/${s}`}
      newLabel="New guide"
    />
  );
}
