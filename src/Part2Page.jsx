import PageShell from './components/PageShell';
import RandomBook from './components/RandomBook';
export default function Part2Page() {
 return <PageShell title="Discover an eye-health book" 
 description="This page uses the Open Library API to find books about ophthalmology, eye diseases and vision care.">
    <RandomBook /></PageShell>;
}
