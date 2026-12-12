import type { BookManifest } from './types';

export const AIDLC_BOOK: BookManifest = {
  slug: 'aidlc',
  vol: 'VOL. 02',
  title: 'Guía Práctica de AI-DLC',
  subtitle: 'Ciclo de desarrollo guiado por especificaciones y compuertas verificables',
  summary:
    'Manual operativo sobre Inception, Construction y Review con trazabilidad documental y control de alcance.',
  status: 'published',
  emblemType: 'fields',
  parts: [
    {
      code: 'I',
      title: 'Fundamentos e Inception',
      emblemType: 'calculus',
      chapters: [
        {
          slug: '01-fundamentos',
          code: '01',
          title: 'Principios de AI-DLC',
          symbol: 'Δ',
          motivation: {
            title: 'Motivación',
            subtitle: 'Por qué el desarrollo con agentes de IA necesita compuertas explícitas antes de editar código.',
          },
          sections: [
            {
              slug: '01-fundamentos/ciclo-y-compuertas',
              code: '1.1',
              title: 'El ciclo y sus compuertas',
              subtitle:
                'Cómo transformar solicitudes abiertas en cambios reproducibles mediante tres fases con aprobación explícita.',
              symbol: 'G',
            },
            {
              slug: '01-fundamentos/trazabilidad',
              code: '1.2',
              title: 'Trazabilidad y alcance acotado',
              subtitle:
                'Por qué cada iteración deja una especificación verificable en docs/aidlc/ antes de tocar código fuente.',
              symbol: 'T',
              hasVideo: true,
            },
          ],
        },
        {
          slug: '02-inception',
          code: '02',
          title: 'Fase 1: Inception',
          symbol: '∇',
          motivation: {
            title: 'Motivación',
            subtitle: 'Cómo evitar retrabajo costoso resolviendo ambigüedades en un contrato técnico de una página.',
          },
          sections: [
            {
              slug: '02-inception/aclaracion-y-contexto',
              code: '2.1',
              title: 'Contexto y preguntas de aclaración',
              subtitle:
                'Reducir incertidumbre arquitectónica antes de diseñar mediante preguntas directas y acotadas.',
              symbol: 'Q',
            },
            {
              slug: '02-inception/especificacion-tecnica',
              code: '2.2',
              title: 'Anatomía de la especificación técnica',
              subtitle:
                'Contratos, inventario exacto de archivos, casos borde y criterios objetivos de verificación.',
              symbol: 'S',
            },
          ],
        },
      ],
    },
    {
      code: 'II',
      title: 'Construcción y Auditoría',
      emblemType: 'quantum',
      chapters: [
        {
          slug: '03-ejecucion',
          code: '03',
          title: 'Construction y Review',
          symbol: 'Ĥ',
          motivation: {
            title: 'Motivación',
            subtitle: 'Separar el acto de construir del acto de auditar para garantizar calidad verificable.',
          },
          sections: [
            {
              slug: '03-ejecucion/construccion-incremental',
              code: '3.1',
              title: 'Construcción incremental verificable',
              subtitle:
                'Implementación paso a paso sin desviaciones silenciosas ni dependencias fuera de contrato.',
              symbol: 'C',
              hasVideo: true,
            },
            {
              slug: '03-ejecucion/auditoria-solo-lectura',
              code: '3.2',
              title: 'Auditoría en solo lectura y veredicto',
              subtitle:
                'Evaluación independiente contra la especificación aprobada, clasificación por severidad y cierre.',
              symbol: 'R',
            },
          ],
        },
      ],
    },
  ],
};
