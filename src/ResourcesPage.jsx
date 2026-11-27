import PageShell from './components/PageShell';
import ResourceManager from './components/ResourceManager';
export default function ResourcesPage() {
 return <PageShell title="Accessibility resources" 
 description="A community list of tools and ideas that can make everyday life easier for people with low vision.">
    <section className="page-panel">
        <h2 className="section-title">Add and manage resources</h2>
        <p className="section-description">Add a useful tool, search the list, edit an entry or remove it. Changes are handled by the Beyond Sight backend.
        </p>
        <ResourceManager /></section></PageShell>;
}
