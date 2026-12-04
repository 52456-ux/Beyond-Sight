import Header from './Header';
import Footer from './Footer';
export default function PageShell({ eyebrow, title, description, children }) {
 return <><Header /><section className="hero page-hero"><div className="container">{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1><p>{description}</p></div></section><main className="container page-main">{children}</main><Footer /></>;
}
