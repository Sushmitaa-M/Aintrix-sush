import React from "react";
import { motion } from "framer-motion";
import { Code2, Users, FileCheck2 } from "lucide-react";
import TiltCard from "./TiltCard";

const CARDS = [
  {
    key: "projects",
    icon: Code2,
    title: "Real projects",
    description:
      "Ship code, designs, or research that reaches production or public documentation.",
  },
  {
    key: "mentorship",
    icon: Users,
    title: "Deep mentorship",
    description:
      "1:1 pairing with senior team members. Weekly critiques. Written feedback.",
  },
  {
    key: "certificates",
    icon: FileCheck2,
    title: "Certificates & letters",
    description:
      "Every completed program receives an AINTRIX certificate and letter of recommendation.",
  },
];

export default function InternshipBenefits() {
  return (
    <section className="border-t border-white/[0.15] py-20" data-testid="internship-benefits">
      <div className="max-w-[1600px] mx-auto px-6 md:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="text-[11px] font-mono uppercase tracking-[0.28em] text-smoke flex items-center gap-3">
            <span className="w-5 h-px bg-white/50" /> Why join
          </div>
          <h2 className="font-display text-3xl md:text-5xl tracking-crush leading-[0.98] max-w-2xl text-white">
            Build your career before graduation.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CARDS.map((card, i) => (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: i * 0.08 }}
            >
              <TiltCard
                maxTilt={4}
                className="group glass-panel rounded-2xl p-7 md:p-8 flex flex-col h-full cursor-default hover:border-white/40 transition-colors duration-500"
                data-testid={`benefit-card-${card.key}`}
              >
                <div className="mb-5 text-white transition-transform duration-500 group-hover:scale-110">
                  <card.icon size={24} strokeWidth={1.5} />
                </div>

                <div className="font-display text-xl md:text-2xl tracking-tight2 leading-tight mb-3 text-white">
                  {card.title}
                </div>

                <div className="text-smoke text-sm md:text-[15px] leading-relaxed flex-1">
                  {card.description}
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
