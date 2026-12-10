/* Núcleo em C dos dois motores de partida, com as mesmas fórmulas de futebol.py e gridiron.py.
   Serve só para acelerar as simulações longas (mundo_*.py); a referência das fórmulas continua nos .py.
   Compilar: gcc -O3 -march=native -shared -fPIC -o libnucleo.so nucleo.c -lm   (nucleo.py faz isso sozinho) */
#include <math.h>
#include <stdint.h>

typedef struct { uint64_t s; } Rng;
static inline uint64_t prox(Rng *r) { uint64_t z = (r->s += 0x9E3779B97F4A7C15ULL); z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL; z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL; return z ^ (z >> 31); }
static inline double u01(Rng *r) { return (prox(r) >> 11) * (1.0 / 9007199254740992.0); }
static inline int entre(Rng *r, int a, int b) { return a + (int)(u01(r) * (b - a + 1)); }

/* ------------------------------------------------------------------ futebol */
static double CURVA[7] = {0.0, 0.60, 0.80, 0.92, 1.00, 1.02, 1.04};
/* curva do meio-campo com 5 e 6 jogadores (para experimentos de calibragem) */
void config_curva_meio(double c5, double c6) { CURVA[5] = c5; CURVA[6] = c6; }
static const double CURVA_DEF[7] = {0.0, 0.50, 0.70, 0.86, 1.00, 1.05, 1.08};
static const double CURVA_ATA[7] = {0.0, 0.66, 0.86, 0.94, 1.00, 1.04, 1.06};
static double RITMO[3] = {0.86, 1.0, 1.08};          /* retranca, equilibrada, ofensiva */
static double POST_DEF[3] = {1.10, 1.0, 0.86}, POST_ATA[3] = {0.88, 1.0, 1.10};

/* encaixe entre posturas: ofensiva pressiona a equilibrada (ATA), retranca contra-ataca a ofensiva (ATA), equilibrada controla a retranca (MEI) */
static double ENC_OF_EQ = 1.18, ENC_RET_OF = 1.50, ENC_EQ_RET = 1.28;
void config_encaixe(double of_eq, double ret_of, double eq_ret) { ENC_OF_EQ = of_eq; ENC_RET_OF = ret_of; ENC_EQ_RET = eq_ret; }
static void encaixe(double *eu, int meu, int dele) {
    if (meu == 2 && dele == 1) eu[3] *= ENC_OF_EQ;
    if (meu == 0 && dele == 2) eu[3] *= ENC_RET_OF;
    if (meu == 1 && dele == 0) eu[2] *= ENC_EQ_RET;
}

/* troca os efeitos das posturas (para experimentos de calibragem) */
void config_posturas(const double *def, const double *ata, const double *ritmo) {
    for (int i = 0; i < 3; i++) { POST_DEF[i] = def[i]; POST_ATA[i] = ata[i]; RITMO[i] = ritmo[i]; }
}

static void setores(const double *f, const int *forma, int post, int casa, int expulsos, double *s) {
    int d = forma[0], m = forma[1], a = forma[2];
    for (int k = 0; k < expulsos; k++) {
        if (m >= d && m >= a && m > 0) m--; else if (d >= a && d > 0) d--; else if (a > 0) a--;
    }
    double k = casa ? 1.055 : 1.0;
    s[0] = f[0] * k;
    s[1] = f[1] * CURVA_DEF[d > 6 ? 6 : d] * k * POST_DEF[post];
    s[2] = f[2] * CURVA[m > 6 ? 6 : m] * k;
    s[3] = f[3] * CURVA_ATA[a > 6 ? 6 : a] * k * POST_ATA[post];
}

/* f: GOL, DEF, MEI, ATA (médias por setor). out: gols[2], amarelos[2], vermelhos[2] */
static void trecho_fut(Rng *rr, const double *fa, const double *fb, const int *forma_a, const int *forma_b,
                       int post_a, int post_b, int mando, int minutos, int *out);

void partida_fut(uint64_t seed, const double *fa, const double *fb, const int *forma_a, const int *forma_b,
                 int post_a, int post_b, int mando, int *out) {
    Rng r = {seed};
    for (int i = 0; i < 6; i++) out[i] = 0;
    trecho_fut(&r, fa, fb, forma_a, forma_b, post_a, post_b, mando, 90 + entre(&r, 1, 3) + entre(&r, 2, 6), out);
}

/* simula só um trecho (por exemplo um tempo), somando em out; vermelhos já existentes entram por out[4] e out[5] */
void trecho_partida_fut(uint64_t seed, const double *fa, const double *fb, const int *forma_a, const int *forma_b,
                        int post_a, int post_b, int mando, int minutos, int *out) {
    Rng r = {seed};
    trecho_fut(&r, fa, fb, forma_a, forma_b, post_a, post_b, mando, minutos, out);
}

static void trecho_fut(Rng *rr, const double *fa, const double *fb, const int *forma_a, const int *forma_b,
                       int post_a, int post_b, int mando, int minutos, int *out) {
    Rng r = *rr;
    int gols[2] = {0, 0}, am[2] = {0, 0}, vm[2] = {out[4], out[5]}, visto[2] = {-1, -1};
    double ritmo = RITMO[post_a] * RITMO[post_b];
    double s[2][4], posse[2] = {0.5, 0.5};
    for (int t = 0; t < minutos; t++) {
        if (visto[0] != vm[0] || visto[1] != vm[1]) {
            visto[0] = vm[0]; visto[1] = vm[1];
            setores(fa, forma_a, post_a, mando, vm[0], s[0]);
            setores(fb, forma_b, post_b, 0, vm[1], s[1]);
            encaixe(s[0], post_a, post_b); encaixe(s[1], post_b, post_a);
            double ma = pow(s[0][2], 2.8), mb = pow(s[1][2], 2.8), tot = ma + mb;
            if (tot > 0) { posse[0] = ma / tot; posse[1] = mb / tot; } else { posse[0] = posse[1] = 0.5; }
        }
        for (int i = 0; i < 2; i++) {
            int j = 1 - i;
            if (u01(&r) < 0.135 * ritmo * posse[i]) {
                double p;
                if (u01(&r) < 0.025) p = 0.76;
                else {
                    double atq = s[i][3] * s[i][3], b = 0.65 * s[j][1] + 0.35 * s[j][0], dfs = b * b;
                    double duelo = (atq + dfs > 0) ? atq / (atq + dfs) : 0;
                    p = 0.2165 * duelo / 0.5; if (p > 0.45) p = 0.45; if (p < 0.04) p = 0.04;
                }
                if (u01(&r) < p) gols[i]++;
            }
            if (u01(&r) < 0.022) { am[i]++; if (u01(&r) < (am[i] - 1) / 11.0 * 0.25) { if (vm[i] < 4) vm[i]++; } }
            if (u01(&r) < 0.0006) { if (vm[i] < 4) vm[i]++; }
        }
    }
    out[0] += gols[0]; out[1] += gols[1]; out[2] += am[0]; out[3] += am[1]; out[4] = vm[0]; out[5] = vm[1];
    *rr = r;
}

/* ------------------------------------------------------------------ gridiron */
/* u: PASSE, CORRIDA, DEF_PASSE, DEF_CORR, K, P.  pl: fração de passe, chance de arriscar a 4ª descida,
   multiplicador do relógio por série, multiplicador de jogada longa sofrida (blitz = 2). */
enum { TD = 1, FG, FG_ERRADO, TURNOVER, DOWNS, PUNT };

static double p_fg(double dist, double k) {
    double base = dist <= 30 ? 0.97 : fmax(0.35, 0.97 - (dist - 30) * 0.0168);
    double p = base * (0.92 + 0.16 * k / 100); return p > 0.99 ? 0.99 : p;
}

/* modo: 0 normal; 1 precisa só de field goal (empatado ou perdendo por até 3 no fim); 2 precisa de touchdown; 3 prorrogação */
static double TO_PASSE = 0.047, TO_CORRIDA = 0.024, FD_BASE = 0.70;
void config_grid(double to_passe, double to_corrida, double fd_base) { TO_PASSE = to_passe; TO_CORRIDA = to_corrida; FD_BASE = fd_base; }

static int campanha(Rng *r, const double *of, const double *df, const double *pl_of, const double *pl_df, int jarda, int modo, int *seg, int *prox_jarda) {
    *seg = 0;
    for (;;) {
        if ((modo == 1 || modo == 3) && jarda >= 62) {
            if (u01(r) < p_fg(100 - jarda + 17, of[4])) { *prox_jarda = 25; return FG; }
            int x = 100 - jarda + 7; *prox_jarda = x < 20 ? 20 : x; return FG_ERRADO;
        }
        *seg += (int)(entre(r, 42, 82) * pl_of[2]);
        int passe = u01(r) < pl_of[0];
        double o = passe ? of[0] : of[1], d = passe ? df[2] : df[3];
        double oe = pow(o, 1.2), de = pow(d, 1.2), v = oe / (oe + de);
        if (u01(r) < (passe ? TO_PASSE : TO_CORRIDA) * (1.5 - v)) { int x = 100 - jarda - entre(r, -5, 15); *prox_jarda = x < 1 ? 1 : x; return TURNOVER; }
        if (u01(r) < (passe ? 0.125 * pl_df[3] : 0.05) * (0.5 + v)) jarda += entre(r, 25, 60);   /* jogada longa: 12,5% no passe, 5% na corrida */
        else {
            double pfd = FD_BASE * v / 0.5; if (pfd > 0.90) pfd = 0.90; if (pfd < 0.40) pfd = 0.40;
            if (u01(r) < pfd) jarda += entre(r, 10, 18);
            else {
                jarda += entre(r, 0, 9);
                if (jarda >= 100) { *prox_jarda = 25; return TD; }
                if (jarda >= 63 && modo != 2) {
                    if (u01(r) < p_fg(100 - jarda + 17, of[4])) { *prox_jarda = 25; return FG; }
                    int x = 100 - jarda + 7; *prox_jarda = x < 20 ? 20 : x; return FG_ERRADO;
                }
                if (modo == 2 || (modo == 3 && jarda >= 40) || (jarda >= 50 && u01(r) < pl_of[1])) {
                    if (u01(r) < 0.50 * v / 0.5) { jarda += entre(r, 1, 8); if (jarda >= 100) { *prox_jarda = 25; return TD; } continue; }
                    *prox_jarda = 100 - jarda; return DOWNS;
                }
                int punt = entre(r, 36, 50) + (int)((of[5] - 60) / 10);
                if (jarda + punt >= 100) *prox_jarda = 20; else { int x = 100 - (jarda + punt); *prox_jarda = x < 20 ? 20 : x; }
                return PUNT;
            }
        }
        if (jarda >= 100) { *prox_jarda = 25; return TD; }
    }
}

static int pontos(Rng *r, int res) { return res == TD ? 6 + (u01(r) < 0.94) : (res == FG ? 3 : 0); }

/* ot: 0 = sem prorrogação (pode empatar); 1 = NFL temporada regular (10 min, posse para os dois, pode empatar);
   2 = até haver vencedor (posse para os dois).  out: pts[2], td[2], fg[2], turnovers[2], punts[2], campanhas[2], foi_ot */
void partida_grid(uint64_t seed, const double *ua, const double *ub, int mando, const double *pl_a, const double *pl_b, int ot, int *out) {
    Rng r = {seed};
    double u[2][6];
    for (int i = 0; i < 6; i++) { u[0][i] = ua[i] * ((mando && i < 4) ? 1.02 : 1.0); u[1][i] = ub[i]; }
    const double *pl[2] = {pl_a, pl_b};
    for (int i = 0; i < 13; i++) out[i] = 0;
    int primeiro = entre(&r, 0, 1);
    for (int metade = 0; metade < 2; metade++) {
        int relogio = 1800, posse = metade == 0 ? primeiro : 1 - primeiro, jarda = 25;
        while (relogio > 0) {
            int dif = out[posse] - out[1 - posse];
            int modo = (metade == 1 && relogio <= 200) ? ((dif <= 0 && dif >= -3) ? 1 : (dif < -3 ? 2 : 0)) : 0;
            int seg, pj, res = campanha(&r, u[posse], u[1 - posse], pl[posse], pl[1 - posse], jarda, modo, &seg, &pj);
            relogio -= seg;
            if (relogio < 0 && (res == TD || res == FG) && modo == 0 && u01(&r) < 0.5) res = 0;
            if (res == TD) out[2 + posse]++; else if (res == FG) out[4 + posse]++;
            else if (res == TURNOVER) out[6 + posse]++; else if (res == PUNT) out[8 + posse]++;
            out[10 + posse]++;
            out[posse] += pontos(&r, res);
            posse = 1 - posse; jarda = pj;
        }
    }
    if (out[0] != out[1] || ot == 0) return;
    out[12] = 1;
    int relogio = ot == 1 ? 600 : 1 << 30, posse = entre(&r, 0, 1), jarda = 25, n = 0;
    while (relogio > 0) {
        int seg, pj, res = campanha(&r, u[posse], u[1 - posse], pl[posse], pl[1 - posse], jarda, 3, &seg, &pj);   /* prorrogação: qualquer field goal serve e arrisca-se a 4ª descida do meio-campo em diante */
        relogio -= seg;
        if (relogio < 0 && ot == 1 && (res == TD || res == FG) && u01(&r) < 0.5) res = 0;
        out[posse] += pontos(&r, res);
        n++; posse = 1 - posse; jarda = pj;
        if (n >= 2 && out[0] != out[1]) return;          /* os dois já tiveram a bola e há vencedor */
    }
}
