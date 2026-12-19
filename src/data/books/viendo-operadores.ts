import type { BookManifest } from './types';

export const VIENDO_OPERADORES: BookManifest = {
  slug: 'viendo-operadores',
  vol: 'VOL. 01',
  title: 'Viendo Operadores',
  subtitle: 'De los bits a los operadores cuánticos y qubits',
  summary:
    'Recorrido visual por los operadores matemáticos desde bits y números hasta campos vectoriales, mecánica cuántica y qubits.',
  status: 'published',
  emblemType: 'calculus',
  parts: [
    {
      code: 'I',
      title: 'Fundamentos discretos y algebraicos',
      emblemType: 'reals',
      chapters: [
        {
          slug: '00-operando-bits',
          code: '00',
          title: 'Operar con bits',
          symbol: '0/1',
          motivation: true,
          status: 'published',
          sections: [
            {
              slug: '00-operando-bits/operar-con-bits',
              code: '0.1',
              title: 'Operar con bits',
              hasSimulator: true,
            },
          ],
        },
        {
          slug: '01-numeros',
          code: '01',
          title: 'Operar números',
          symbol: 'ℝ',
          motivation: true,
          status: 'published',
          sections: [
            {
              slug: '01-numeros/cuatro-operaciones-basicas',
              code: '1.1',
              title: 'Cuatro operaciones básicas',
              hasSimulator: true,
              status: 'published',
            },
            {
              slug: '01-numeros/otras-operaciones-basicas',
              code: '1.2',
              title: 'Otras operaciones básicas',
              subtitle: 'Raíz, logaritmo, potencia y valor absoluto.',
              hasSimulator: true,
              status: 'published',
            },
            {
              slug: '01-numeros/operar-imaginarios',
              code: '1.3',
              title: 'Operar imaginarios',
              status: 'draft',
            },
          ],
        },
        {
          slug: '02-vectores-matrices',
          code: '02',
          title: 'Operar vectores y matrices',
          symbol: 'M',
          motivation: true,
          status: 'draft',
          sections: [
            {
              slug: '02-vectores-matrices/producto-punto',
              code: '2.1',
              title: 'Producto punto',
            },
            {
              slug: '02-vectores-matrices/producto-vectorial',
              code: '2.2',
              title: 'Producto vectorial',
            },
            {
              slug: '02-vectores-matrices/matriz-operando-vector',
              code: '2.3',
              title: 'Una matriz operando un vector',
            },
            {
              slug: '02-vectores-matrices/invariantes-operacionales',
              code: '2.4',
              title: 'Invariantes operacionales',
            },
          ],
        },
      ],
    },
    {
      code: 'II',
      title: 'Operadores sobre funciones',
      emblemType: 'calculus',
      chapters: [
        {
          slug: '03-funciones',
          code: '03',
          title: 'Operar funciones',
          symbol: 'D',
          motivation: true,
          status: 'draft',
          sections: [
            {
              slug: '03-funciones/derivada',
              code: '3.1',
              title: 'Derivada',
            },
            {
              slug: '03-funciones/mas-derivadas',
              code: '3.2',
              title: 'Más derivadas',
            },
            {
              slug: '03-funciones/integral',
              code: '3.3',
              title: 'Integral',
            },
            {
              slug: '03-funciones/mas-integrales',
              code: '3.4',
              title: 'Más integrales',
            },
            {
              slug: '03-funciones/convolucion',
              code: '3.5',
              title: 'Convolución',
            },
            {
              slug: '03-funciones/transformada-de-fourier',
              code: '3.6',
              title: 'Transformada de Fourier',
            },
            {
              slug: '03-funciones/transformada-de-laplace',
              code: '3.7',
              title: 'Transformada de Laplace',
            },
          ],
        },
      ],
    },
    {
      code: 'III',
      title: 'Operadores sobre campos',
      emblemType: 'fields',
      chapters: [
        {
          slug: '04-campos',
          code: '04',
          title: 'Operar campos',
          symbol: '∇',
          motivation: true,
          status: 'draft',
          sections: [
            {
              slug: '04-campos/gradiente',
              code: '4.1',
              title: 'Gradiente',
            },
            {
              slug: '04-campos/divergencia',
              code: '4.2',
              title: 'Divergencia',
            },
            {
              slug: '04-campos/rotacional',
              code: '4.3',
              title: 'Rotacional',
            },
            {
              slug: '04-campos/laplaciano',
              code: '4.4',
              title: 'Laplaciano',
            },
            {
              slug: '04-campos/integrales-con-vectores',
              code: '4.5',
              title: 'Integrales con vectores',
            },
          ],
        },
      ],
    },
    {
      code: 'IV',
      title: 'Física cuántica y qubits',
      emblemType: 'quantum',
      chapters: [
        {
          slug: '05-estados-fisicos',
          code: '05',
          title: 'Operar estados físicos',
          symbol: 'Ĥ',
          motivation: true,
          status: 'draft',
          sections: [
            {
              slug: '05-estados-fisicos/operador-posicion',
              code: '5.1',
              title: 'Operador posición',
            },
            {
              slug: '05-estados-fisicos/operador-momento',
              code: '5.2',
              title: 'Operador momento',
            },
            {
              slug: '05-estados-fisicos/hamiltoniano',
              code: '5.3',
              title: 'Hamiltoniano',
            },
            {
              slug: '05-estados-fisicos/operador-aniquilador',
              code: '5.4',
              title: 'Operador aniquilador',
            },
            {
              slug: '05-estados-fisicos/operador-creador',
              code: '5.5',
              title: 'Operador creador',
            },
            {
              slug: '05-estados-fisicos/conmutador',
              code: '5.6',
              title: 'Operar con operadores',
              subtitle: 'Conmutadores y álgebra de operadores.',
            },
          ],
        },
        {
          slug: '06-qubits',
          code: '06',
          title: 'Operar con qubits',
          symbol: '|ψ⟩',
          motivation: true,
          status: 'draft',
          sections: [
            {
              slug: '06-qubits/operar-con-qubits',
              code: '6.1',
              title: 'Operar con qubits',
            },
          ],
        },
      ],
    },
  ],
};
