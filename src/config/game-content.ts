import type { LevelContent } from '@/domain/game/content';

export const GAME_LEVELS: readonly LevelContent[] = [
  {
    id: 1,
    title: 'Conhecendo o papai',
    icon: 'telescope',
    questions: [
      {
        id: 'papai-1',
        question: 'Em qual mês o papai nasceu?',
        answer: 'OUTUBRO',
        hint: 'É o décimo mês do ano.',
      },
      {
        id: 'papai-2',
        question: 'O que o papai utiliza para pilotar virtualmente?',
        answer: 'VOLANTE',
        hint: 'É utilizado para controlar a direção de um carro.',
      },
      {
        id: 'papai-3',
        question: 'Qual é a profissão do papai?',
        answer: 'DESENVOLVEDOR',
        hint: 'Transforma ideias em software através de código.',
      },
      {
        id: 'papai-4',
        question: 'Em qual gigante da tecnologia o papai atua como terceiro?',
        answer: 'GOOGLE',
        hint: 'Empresa responsável pelo maior buscador da internet.',
      },
      {
        id: 'papai-5',
        question: 'Qual é o nome do projeto pessoal de planejamento financeiro do papai?',
        answer: 'PLANEJABOLSO',
        hint: 'O nome combina planejamento e dinheiro.',
      },
      {
        id: 'papai-6',
        question: 'Qual é o esporte favorito do papai?',
        answer: 'FÓRMULA 1',
        hint: 'A principal categoria do automobilismo mundial.',
      },
      {
        id: 'papai-7',
        question: 'Qual é o jogo favorito do papai?',
        answer: 'THE WITCHER 3',
        hint: 'Um RPG protagonizado por Geralt de Rívia.',
      },
      {
        id: 'papai-8',
        question: 'Qual é o filme favorito do papai?',
        answer: 'CORRA',
        hint: 'Filme de terror psicológico dirigido por Jordan Peele.',
      },
      {
        id: 'papai-9',
        question: 'Qual foi a primeira reação do papai ao descobrir a gravidez?',
        answer: 'RISADA',
        hint: 'O nervosismo e a surpresa fizeram o papai reagir de uma maneira engraçada.',
        curiosity: 'O papai ficou tão nervoso e surpreso com a notícia que começou a rir!',
      },
      {
        id: 'papai-10',
        question: 'Qual é o modelo e o ano do carro dos sonhos do papai?',
        answer: 'CIVIC TYPE R 1998',
        hint: 'Um esportivo japonês da Honda, fabricado no mesmo ano em que o papai nasceu.',
        autoRevealSegments: ['1998'],
      },
    ],
  },
  {
    id: 2,
    title: 'Conhecendo a mamãe',
    icon: 'books',
    questions: [
      {
        id: 'mamae-1',
        question: 'Em qual mês a mamãe nasceu?',
        answer: 'MARÇO',
        hint: 'É o terceiro mês do ano.',
      },
      {
        id: 'mamae-2',
        question: 'Como a mamãe nasceu antes do tempo previsto?',
        answer: 'PREMATURA',
        hint: 'A mamãe estava tão apressada para conhecer o mundo que chegou antes da hora.',
      },
      {
        id: 'mamae-3',
        question: 'O que a mamãe mais gosta de fazer depois do almoço?',
        answer: 'DORMIR',
        hint: 'Depois de comer, a cama e o travesseiro são seus melhores amigos.',
      },
      {
        id: 'mamae-4',
        question: 'Qual é a comida favorita da mamãe?',
        answer: 'FRICASSÊ DE FRANGO',
        hint: 'Um prato cremoso que leva frango e batata palha.',
        autoRevealSegments: ['DE FRANGO'],
      },
      {
        id: 'mamae-5',
        question: 'Quando a mamãe se emociona, o que ela faz com facilidade?',
        answer: 'CHORAR',
        hint: 'Seja de alegria, tristeza ou emoção, as lágrimas sempre aparecem.',
      },
      {
        id: 'mamae-6',
        question: 'Qual é a profissão da mamãe?',
        answer: 'TÉCNICA DE ENFERMAGEM',
        hint: 'Uma profissão dedicada ao cuidado e à saúde das pessoas.',
        autoRevealSegments: ['TÉCNICA DE'],
      },
      {
        id: 'mamae-7',
        question: 'Qual foi a primeira coisa que a mamãe fez quando descobriu a gravidez?',
        answer: 'CHAMOU A VOVÓ',
        hint: 'A primeira pessoa que ela chamou foi alguém que também conhece muito bem o significado de ser mãe.',
        curiosity:
          'Assim que descobriu a gravidez, a mamãe chamou pela própria mãe, a vovó do bebê!',
      },
      {
        id: 'mamae-8',
        question: 'Qual é o hobby da mamãe que permite viajar sem sair de casa?',
        answer: 'LEITURA',
        hint: 'Basta abrir um livro para começar uma nova aventura.',
      },
      {
        id: 'mamae-9',
        question: 'Qual é o gênero de filme favorito da mamãe?',
        answer: 'TERROR',
        hint: 'Quanto mais assustador, melhor!',
      },
      {
        id: 'mamae-10',
        question: 'Com quem a mamãe adora passar seu tempo livre?',
        answer: 'FAMÍLIA',
        hint: 'São as pessoas com quem ela ama compartilhar momentos especiais.',
      },
    ],
  },
  {
    id: 3,
    title: 'Nossa gravidez',
    icon: 'ultrasound',
    questions: [
      {
        id: 'gravidez-1',
        question: 'Qual exame permite ver o bebê ainda dentro da barriga da mamãe?',
        answer: 'ULTRASSOM',
        hint: 'É o exame que proporciona as primeiras imagens do bebê.',
      },
      {
        id: 'gravidez-2',
        question: 'O que ficou ainda mais intenso na mamãe por causa dos hormônios da gravidez?',
        answer: 'SENSIBILIDADE',
        hint: 'Se a mamãe já era chorona antes, imagine agora!',
      },
      {
        id: 'gravidez-3',
        question: 'Qual foi a reação dos avós ao descobrirem a gravidez?',
        answer: 'INCREDULIDADE',
        hint: 'A notícia foi tão surpreendente que parecia difícil acreditar.',
      },
      {
        id: 'gravidez-4',
        question: 'Qual é o som que os papais ficam ansiosos para ouvir no ultrassom?',
        answer: 'BATIMENTOS',
        hint: 'É o som do pequeno coração do bebê.',
      },
      {
        id: 'gravidez-5',
        question: 'O que cresce na mamãe conforme o bebê vai se desenvolvendo?',
        answer: 'BARRIGA',
        hint: 'É onde o bebê cresce durante a gestação.',
      },
      {
        id: 'gravidez-6',
        question: 'Quantos meses dura aproximadamente uma gestação?',
        answer: 'NOVE',
        hint: 'É o número que vem imediatamente antes do dez.',
      },
      {
        // Intentional trick question: keep the wording and the gentle hint as approved.
        id: 'gravidez-7',
        question: 'O que não poderia faltar entre os papais para que o bebê chegasse?',
        answer: 'AMOR',
        hint: 'É algo que os papais compartilham todos os dias.',
      },
      {
        id: 'gravidez-8',
        question: 'Como são chamados os períodos de três meses que dividem a gestação?',
        answer: 'TRIMESTRES',
        hint: 'A gestação é dividida em três desses períodos.',
      },
      {
        id: 'gravidez-9',
        question:
          'Como é chamado o primeiro espaço preparado pelos papais para receber o bebê em casa?',
        answer: 'QUARTINHO',
        hint: 'Um cantinho especial, preparado com muito carinho para a chegada do bebê.',
      },
      {
        id: 'gravidez-10',
        question: 'Como é chamada a ligação física entre o bebê e a placenta?',
        answer: 'CORDÃO UMBILICAL',
        hint: 'É cortado após o nascimento do bebê.',
      },
    ],
  },
  {
    id: 4,
    title: 'Nosso bebê',
    icon: 'rattle',
    questions: [
      {
        id: 'bebe-1',
        question: 'O que os papais terão que trocar várias vezes ao dia?',
        answer: 'FRALDA',
        hint: 'Os papais precisarão de um bom estoque desse item.',
      },
      {
        id: 'bebe-2',
        question: 'Qual será a principal forma de comunicação do bebê nos primeiros meses?',
        answer: 'CHORO',
        hint: 'Pode significar fome, desconforto ou simplesmente vontade de colo.',
      },
      {
        id: 'bebe-3',
        question: 'O que os papais terão menos tempo para fazer após a chegada do bebê?',
        answer: 'DORMIR',
        hint: 'A mamãe, principalmente, vai sentir muita saudade disso!',
      },
      {
        id: 'bebe-4',
        question: 'Qual hábito a mamãe vai querer incentivar no bebê desde pequeno?',
        answer: 'LEITURA',
        hint: 'Uma paixão da mamãe que permite conhecer novos mundos através das páginas.',
      },
      {
        id: 'bebe-5',
        question: 'O que o bebê pode fazer depois de mamar para liberar o ar que engoliu?',
        answer: 'ARROTAR',
        hint: 'Um pequeno barulho que pode trazer um grande alívio.',
      },
      {
        id: 'bebe-6',
        question: 'O que os papais utilizarão para passear com o bebê, empurrando-o pelas ruas?',
        answer: 'CARRINHO',
        hint: 'Um veículo sem motor e sem volante.',
      },
      {
        id: 'bebe-7',
        question: 'O que os avós vão querer dar ao bebê sempre que estiverem por perto?',
        answer: 'COLO',
        hint: 'O bebê provavelmente será disputado pelos avós para receber isso.',
      },
      {
        id: 'bebe-8',
        question:
          'Quem provavelmente vai mimar o bebê e deixar fazer tudo aquilo que os papais não deixam?',
        answer: 'FAMÍLIA',
        hint: 'Inclui os avós, tios e todas aquelas pessoas que vão encher o bebê de mimos!',
      },
      {
        id: 'bebe-9',
        question: 'O que os papais vão tirar do bebê em praticamente todos os momentos?',
        answer: 'FOTOS',
        hint: 'A memória dos celulares dos papais vai ficar cheia delas.',
      },
      {
        id: 'bebe-10',
        question: 'O que os papais estão ansiosos para ouvir e disputarão se será papai ou mamãe?',
        answer: 'PRIMEIRA PALAVRA',
        hint: 'Será que o papai ou a mamãe vai ganhar essa disputa?',
      },
    ],
  },
];
