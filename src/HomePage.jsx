import Header from './components/Header';
import PostCard from './components/PostCard';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import './App.css';

const posts = [
 {  id: 1, image: 'https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=800&h=400&fit=crop',
    imageAlt: 'Laptop on a desk',
    meta: 'September 15, 2026 · Personal Journey · Alex', 
    title: 'How partial vision loss changed my life — and gave it new purpose', 
    description: 'When my vision started fading, I thought my world was shrinking. Instead, it opened a path I never expected: helping others who walk the same road.', 
    href: 'post1.html' },
 {  id: 2, image: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=400&fit=crop', 
    imageAlt: 'Ocean and beach', 
    meta: 'September 10, 2026 · Practical Tips · Alex', 
    title: 'Everyday tools that make life with low vision easier', 
    description: 'From screen readers and magnification apps to simple home adjustments — practical things that can help people become more independent.', 
    href: 'post2.html' },
];
export default function HomePage() {
 return <div>
   <Header />
   <section className="hero">
      <div className="container">
         <h1>Welcome to Beyond Sight</h1>
         <p>Living with low vision and helping others find their way</p>
         <a href="#posts" className="btn btn-light">Read the articles</a>
      </div>
   </section>
   <main className="container">
      <div className="layout">
         <section className="posts" id="posts">
            <h2 className="section-title">Latest posts</h2>
            {posts.map(post => <PostCard key={post.id} post={post} />)}
            </section>
            <Sidebar />
            </div>
            <section className="page-shortcuts">
               <h2 className="section-title">Explore Beyond Sight</h2>
               <div className="shortcut-grid">
                  <a className="shortcut-card" href="accessibility.html">
                     <h3>Accessibility resources</h3>
                     <p>Share, search and manage helpful accessibility tools.</p>
                     <span>Open resources →</span>
                  </a>
                  <a className="shortcut-card" href="part2.html">
                     <h3>Open Library</h3>
                     <p>Discover a random book about eye health and ophthalmology.</p>
                     <span>Find a book →</span>
                  </a>
                  <a className="shortcut-card" href="part3.html">
                     <h3>AI tools</h3>
                     <p>Read text or image content aloud and transcribe speech.</p>
                     <span>Open AI tools →</span>
                  </a>
               </div>
            </section>
         </main>
         <Footer />
      </div>;
}
