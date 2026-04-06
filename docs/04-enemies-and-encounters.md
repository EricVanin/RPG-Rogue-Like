# Inimigos e Encontros

## Inimigos comuns do MVP

### Raider

- Melee agressivo
- Movimento medio
- Procura o alvo mais proximo
- Funcao: pressionar o jogador e forcar trocas

### Cult Archer

- Ataque a distancia
- Defesa baixa
- Mantem distancia quando possivel
- Funcao: punir exposicao e mau posicionamento

### Bone Acolyte

- Suporte ofensivo
- Usa debuff simples ou dano magico leve
- Funcao: criar prioridade de alvo

## Elite

### Iron Warden

- HP alto
- Defesa alta
- Ataque em linha curta
- Funcao: testar controle de espaco e uso correto do `Guard`

## Boss

### Fallen Captain

- Guerreiro corrompido
- Alterna entre postura ofensiva e defensiva
- Invoca pressao de zona ou ataques em arco
- Deve exigir leitura de turno e escolha de timing, nao apenas dano bruto

## Tipos de encontro

- Combate normal: 2 a 4 inimigos
- Evento: escolha com efeito simples de risco ou beneficio
- Loja: compra curta com cura, buff ou melhoria
- Elite: encontro mais dificil com recompensa acima da media
- Boss: encerra a run

## IA do MVP

Regras simples e previsiveis:

- Melee vai no alvo mais proximo
- Ranged procura atacar mantendo distancia minima
- Unidade com skill usa skill quando o alvo ideal estiver valido
- Se nao houver acao util, move para melhorar alcance no proximo turno

## Curva de dificuldade

- Nos iniciais apresentam funcao de cada inimigo separadamente
- Meio da run combina papeis diferentes
- Elite e boss testam leitura de padrao e economia de cooldown
