import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Zap, Users, BarChart3, Lock } from "lucide-react";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useLocation } from "wouter";

/**
 * Arkline TrustOps Landing Page
 * Design: Enterprise Minimalism with Geometric Precision
 * Color Palette: Deep slate blue (#1e3a5f), Vibrant teal (#0ea5e9)
 * Typography: Poppins (headlines), Inter (body)
 */

export default function Home() {
  // The userAuth hooks provides authentication state
  // To implement login/logout functionality, simply call logout() or redirect to getLoginUrl()
  let { user, loading, error, isAuthenticated, logout } = useAuth();
  const [, navigate] = useLocation();

  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const submitEmailMutation = trpc.contact.submitEmail.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    
    try {
      await submitEmailMutation.mutateAsync({ email });
      setSubmitted(true);
      setEmail("");
      toast.success("Thanks! We'll be in touch soon.");
      setTimeout(() => setSubmitted(false), 3000);
    } catch (error) {
      toast.error("Failed to submit. Please try again.");
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1419] text-white">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-[#0f1419]/95 backdrop-blur-sm border-b border-gray-800">
        <div className="container mx-auto px-4 py-3 md:py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663392940801/94i2FstW6T6PpjyBnpndBj/53974602-75B7-4045-B66A-0FBD4703743E_08e5a5be.png"
              alt="Arkline Logo"
              className="h-8 md:h-10 w-auto"
            />
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#problem" className="text-sm text-gray-300 hover:text-[#0ea5e9] transition-colors">
              Problem
            </a>
            <a href="#solution" className="text-sm text-gray-300 hover:text-[#0ea5e9] transition-colors">
              Solution
            </a>
            <a href="#how-it-works" className="text-sm text-gray-300 hover:text-[#0ea5e9] transition-colors">
              How It Works
            </a>
            <a href="#cta" className="text-sm text-gray-300 hover:text-[#0ea5e9] transition-colors">
              Pilot Offer
            </a>
            {isAuthenticated ? (
              <>
                <Button size="sm" className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white" onClick={() => navigate("/dashboard")}>
                  Dashboard
                </Button>
                <Button size="sm" variant="outline" className="border-gray-600 text-gray-300" onClick={() => logout()}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white" onClick={() => navigate("/login")}>
                  Login
                </Button>
                <Button size="sm" variant="outline" className="border-[#0ea5e9] text-[#0ea5e9]" onClick={() => navigate("/signup")}>
                  Sign Up
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 md:pt-20 md:pb-32 bg-gradient-to-br from-[#0f1419] via-[#1a1f2e] to-[#0f1419]">
        <div className="absolute inset-0 opacity-20 md:opacity-30 hidden md:block">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663392940801/94i2FstW6T6PpjyBnpndBj/arkline-hero-geometric-1-HEAsShxkuPQHawXGLMTD44.webp"
            alt="Hero background"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4 md:mb-6 leading-tight">
              Accelerate Enterprise Deals.
              <span className="text-[#0ea5e9]"> Automate Security Questionnaires.</span>
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-gray-300 mb-6 md:mb-8 leading-relaxed">
              Arkline TrustOps empowers B2B SaaS companies to close enterprise deals faster by transforming lengthy security questionnaires into a streamlined, AI-assisted process.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <Button
                size="lg"
                className="bg-[#0ea5e9] hover:bg-[#0284c7] text-white rounded-lg font-semibold transition-smooth text-sm sm:text-base"
                onClick={() => isAuthenticated ? navigate("/dashboard") : navigate("/signup")}
              >
                {isAuthenticated ? "Go to Dashboard" : "Get Started with TrustOps"} <ArrowRight className="ml-2 w-4 h-4 sm:w-5 sm:h-5" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-[#0ea5e9] text-[#0ea5e9] hover:bg-[#0ea5e9] hover:text-[#0f1419] rounded-lg font-semibold transition-smooth text-sm sm:text-base"
                onClick={() => navigate("/login")}
              >
                Login
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problem" className="py-12 md:py-20 bg-gradient-to-b from-[#0f1419] to-[#1a1f2e]">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mb-10 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6">
              The Security Questionnaire Bottleneck
            </h2>
            <p className="text-base sm:text-lg md:text-lg text-gray-300 leading-relaxed">
              Enterprise deals are critical for growth, but they often hit a wall: the security questionnaire. These exhaustive assessments, sometimes hundreds of questions long, can delay sales cycles by weeks or even months. Your engineering and security teams, already stretched thin, are pulled away from core product development to manually fill out spreadsheets, leading to inconsistent responses and frustrating delays. This isn't just an administrative burden; it's a direct threat to your revenue velocity and market competitiveness.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
            {[
              {
                icon: <Zap className="w-6 h-6 md:w-8 md:h-8 text-[#0ea5e9]" />,
                title: "Weeks of Delays",
                description: "Security questionnaires stall enterprise deals for weeks, pushing revenue targets further away.",
              },
              {
                icon: <Users className="w-6 h-6 md:w-8 md:h-8 text-[#0ea5e9]" />,
                title: "Team Distraction",
                description: "Engineering and security teams waste hours filling spreadsheets instead of building products.",
              },
              {
                icon: <BarChart3 className="w-6 h-6 md:w-8 md:h-8 text-[#0ea5e9]" />,
                title: "Inconsistent Answers",
                description: "Responses vary across teams, creating compliance risks and damaging buyer confidence.",
              },
            ].map((item, idx) => (
              <div key={idx} className="bg-[#1a1f2e] p-6 md:p-8 rounded-lg border border-gray-700 hover:border-[#0ea5e9] hover:shadow-lg transition-smooth">
                <div className="mb-4">{item.icon}</div>
                <h3 className="text-lg md:text-xl font-bold text-white mb-3">{item.title}</h3>
                <p className="text-sm md:text-base text-gray-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section id="solution" className="py-12 md:py-20 bg-[#0f1419]">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
            <div className="order-2 md:order-1">
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6">
                Arkline TrustOps: AI-Powered Speed, Human-Verified Accuracy
              </h2>
              <p className="text-base sm:text-lg md:text-lg text-gray-300 mb-6 md:mb-8 leading-relaxed">
                Arkline TrustOps redefines how B2B SaaS companies handle vendor security questionnaires. Our AI-assisted document synthesis intelligently drafts responses by leveraging your existing security documentation—from SOC2 reports to security policies. This isn't generic AI; it's a smart system that understands your unique security posture.
              </p>
              <p className="text-base sm:text-lg md:text-lg text-gray-300 mb-6 md:mb-8 leading-relaxed">
                Every AI-generated response undergoes a meticulous review process by security experts, ensuring accuracy, compliance, and a professional tone that builds trust with your enterprise clients.
              </p>
              <div className="flex flex-col gap-3 md:gap-4">
                {[
                  "AI-assisted response drafting from your security docs",
                  "Expert human review for accuracy and compliance",
                  "Turnaround time: 24-48 hours",
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 md:w-6 md:h-6 text-[#0ea5e9] flex-shrink-0 mt-0.5" />
                    <span className="text-sm md:text-base text-gray-300">{item}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="relative order-1 md:order-2 mb-6 md:mb-0">
              <img
                src="https://d2xsxph8kpxj0f.cloudfront.net/310519663392940801/94i2FstW6T6PpjyBnpndBj/arkline-hero-geometric-2-TJJMfysEwHzw3eLPSxVVqp.webp"
                alt="Solution visualization"
                className="rounded-lg shadow-xl w-full h-auto"
              />
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-12 md:py-20 bg-gradient-to-b from-[#1a1f2e] to-[#0f1419]">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-10 md:mb-16 text-center">
            Three Simple Steps to Accelerated Security Reviews
          </h2>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
            {[
              {
                number: "1",
                title: "Upload Your Documentation",
                description: "Securely upload your essential security documents (SOC2 reports, policies, certifications, etc.) to the Arkline TrustOps platform.",
                icon: <Lock className="w-6 h-6 md:w-8 md:h-8 text-[#0ea5e9]" />,
              },
              {
                number: "2",
                title: "AI Drafts Responses",
                description: "Our AI engine analyzes your documentation and the incoming questionnaire, synthesizing accurate, context-aware draft responses in record time.",
                icon: <Zap className="w-6 h-6 md:w-8 md:h-8 text-[#0ea5e9]" />,
              },
              {
                number: "3",
                title: "Review & Deliver",
                description: "Your team reviews the AI-generated drafts, makes any necessary adjustments, and delivers a polished, comprehensive questionnaire response.",
                icon: <CheckCircle2 className="w-6 h-6 md:w-8 md:h-8 text-[#0ea5e9]" />,
              },
            ].map((step, idx) => (
              <div key={idx} className="relative">
                <div className="bg-[#1a1f2e] p-6 md:p-8 rounded-lg border border-gray-700 h-full">
                  <div className="inline-flex items-center justify-center w-10 h-10 md:w-12 md:h-12 rounded-full bg-[#0ea5e9] bg-opacity-10 mb-4">
                    <span className="text-xl md:text-2xl font-bold text-[#0ea5e9]">{step.number}</span>
                  </div>
                  <h3 className="text-lg md:text-xl font-bold text-white mb-3 md:mb-4">{step.title}</h3>
                  <p className="text-sm md:text-base text-gray-400">{step.description}</p>
                </div>
                {idx < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2">
                    <ArrowRight className="w-8 h-8 text-[#0ea5e9]" />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-12 md:py-20 bg-[#0f1419]">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-10 md:mb-16 text-center">
            Unlock Faster Sales, Empower Your Teams
          </h2>

          <div className="grid md:grid-cols-2 gap-8 md:gap-12">
            {[
              {
                title: "Accelerated Sales Cycles",
                description: "Turn around security questionnaires in 24-48 hours, eliminating procurement bottlenecks and accelerating your path to closing enterprise deals.",
              },
              {
                title: "Consistent & Credible Responses",
                description: "Ensure every answer is accurate, compliant, and aligned with your company's security posture, building stronger trust with enterprise buyers.",
              },
              {
                title: "Reclaim Engineering & Security Time",
                description: "Free your valuable technical teams from tedious administrative tasks, allowing them to focus on innovation and core business objectives.",
              },
              {
                title: "Enhanced Compliance Posture",
                description: "Maintain a centralized, up-to-date knowledge base of security answers, simplifying future audits and compliance efforts.",
              },
            ].map((benefit, idx) => (
              <div key={idx} className="flex gap-4 md:gap-6">
                <div className="flex-shrink-0">
                  <div className="flex items-center justify-center h-10 w-10 md:h-12 md:w-12 rounded-lg bg-[#0ea5e9] bg-opacity-10">
                    <CheckCircle2 className="h-5 w-5 md:h-6 md:w-6 text-[#0ea5e9]" />
                  </div>
                </div>
                <div>
                  <h3 className="text-lg md:text-xl font-bold text-white mb-2">{benefit.title}</h3>
                  <p className="text-sm md:text-base text-gray-400">{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ideal Customer Section */}
      <section className="py-12 md:py-20 bg-gradient-to-b from-[#1a1f2e] to-[#0f1419]">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 md:mb-8">
              Built for Ambitious B2B SaaS
            </h2>
            <p className="text-base sm:text-lg md:text-lg text-gray-300 mb-8 md:mb-12 leading-relaxed">
              Arkline TrustOps is specifically designed for B2B SaaS companies with 20-200 employees, actively selling to enterprise customers. If your business is SOC2 compliant and frequently encounters lengthy security questionnaires that impede your sales process, TrustOps is your strategic advantage.
            </p>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
              {[
                { label: "Company Size", value: "20-200 employees" },
                { label: "Customer Type", value: "Enterprise buyers" },
                { label: "Compliance", value: "SOC2 ready" },
              ].map((item, idx) => (
                <div key={idx} className="bg-[#1a1f2e] p-4 md:p-6 rounded-lg border border-gray-700">
                  <p className="text-xs md:text-sm text-gray-400 mb-2">{item.label}</p>
                  <p className="text-base md:text-lg font-bold text-[#0ea5e9]">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pilot Offer Section */}
      <section className="py-12 md:py-20 bg-[#0f1419]">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-4 md:mb-6">
              Special Pilot Program: $299 Per Questionnaire
            </h2>
            <p className="text-base sm:text-lg md:text-lg text-gray-300 mb-8 md:mb-12 leading-relaxed">
              For a limited time, experience the power of Arkline TrustOps with our exclusive pilot offer. Get your next vendor security questionnaire completed for just $299. This is an unparalleled opportunity to accelerate a critical deal, understand our platform's efficiency firsthand, and see the immediate impact on your sales velocity.
            </p>
            <div className="bg-gradient-to-br from-[#1e3a5f] to-[#0ea5e9] rounded-lg p-8 md:p-12 text-white">
              <div className="text-4xl md:text-5xl font-bold mb-2">$299</div>
              <p className="text-base md:text-lg mb-6 md:mb-8">Per Questionnaire • 24-48 Hour Turnaround</p>
              <Button
                size="lg"
                className="bg-white text-[#1e3a5f] hover:bg-gray-100 rounded-lg font-semibold transition-smooth text-sm md:text-base w-full sm:w-auto"
                onClick={() => document.getElementById("cta-form")?.scrollIntoView({ behavior: "smooth" })}
              >
                Submit Your Questionnaire <ArrowRight className="ml-2 w-4 h-4 md:w-5 md:h-5" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section id="cta" className="py-12 md:py-20 bg-gradient-to-b from-[#1a1f2e] to-[#0f1419]">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-6 md:mb-8 text-center">
              Ready to Close Deals Faster?
            </h2>
            <p className="text-base sm:text-lg md:text-lg text-gray-300 mb-8 md:mb-12 text-center leading-relaxed">
              Don't let security questionnaires be the bottleneck in your enterprise sales pipeline. Submit your next questionnaire to Arkline TrustOps and experience the future of secure, accelerated deal-making.
            </p>

            <form id="cta-form" onSubmit={handleSubmit} className="bg-[#1a1f2e] p-6 md:p-8 rounded-lg border border-gray-700 shadow-lg">
              <div className="mb-6">
                <label htmlFor="email" className="block text-sm font-semibold text-white mb-2">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@company.com"
                  className="w-full px-4 py-3 border border-gray-700 bg-[#0f1419] text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0ea5e9] focus:border-transparent text-base placeholder-gray-500"
                  required
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="w-full bg-[#0ea5e9] hover:bg-[#0284c7] text-white rounded-lg font-semibold transition-smooth text-base"
              >
                {submitted ? "✓ Submitted! We'll be in touch." : "Start Your Pilot"}
              </Button>
              <p className="text-xs text-gray-400 mt-4 text-center">
                We respect your privacy. Unsubscribe at any time.
              </p>
            </form>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0a0d12] text-white py-8 md:py-12 border-t border-gray-800">
        <div className="container mx-auto px-4">
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 mb-6 md:mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img
                  src="https://d2xsxph8kpxj0f.cloudfront.net/310519663392940801/94i2FstW6T6PpjyBnpndBj/53974602-75B7-4045-B66A-0FBD4703743E_08e5a5be.png"
                  alt="Arkline Logo"
                  className="h-6 w-auto"
                />
              </div>
              <p className="text-xs md:text-sm text-gray-400">
                Accelerating enterprise deals through AI-powered security questionnaires.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3 md:mb-4 text-sm md:text-base">Product</h4>
              <ul className="space-y-2 text-xs md:text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Pricing</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Security</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3 md:mb-4 text-sm md:text-base">Company</h4>
              <ul className="space-y-2 text-xs md:text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">About</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3 md:mb-4 text-sm md:text-base">Legal</h4>
              <ul className="space-y-2 text-xs md:text-sm text-gray-400">
                <li><a href="#" className="hover:text-white transition-colors">Privacy</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Terms</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Compliance</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 md:pt-8">
            <p className="text-xs md:text-sm text-gray-400 text-center">
              © 2026 Arkline AI. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
