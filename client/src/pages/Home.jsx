import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import AiTools from "../components/AiTools";
import Footer from "../components/Footer";

const Home = () => {
  return (
    <main className="min-h-screen bg-canvas text-ink">
      <Navbar />
      <Hero />
      <AiTools />
      <Footer />
    </main>
  );
};

export default Home;
