import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import AiTools from "../components/AiTools";
import HowItWorks from "../components/HowItWorks";
import Faq from "../components/Faq";
import Footer from "../components/Footer";

const Home = () => {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <a href="#content" className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60]">
        Skip to content
      </a>
      <Navbar />
      <main id="content" tabIndex={-1} className="outline-none">
        <Hero />
        <AiTools />
        <HowItWorks />
        <Faq />
      </main>
      <Footer />
    </div>
  );
};

export default Home;
