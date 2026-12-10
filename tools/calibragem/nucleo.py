"""Ponte para o núcleo em C (nucleo.c). Compila sozinho na primeira vez; precisa de gcc.

partida_fut(rng, a, b, ...) e partida_grid(rng, a, b, ...) têm as mesmas fórmulas de futebol.py e gridiron.py
e servem só para acelerar as simulações longas.
"""
import ctypes
import os
import subprocess

_dir = os.path.dirname(os.path.abspath(__file__))
_so = os.path.join(_dir, "libnucleo.so")
_src = os.path.join(_dir, "nucleo.c")
if not os.path.exists(_so) or os.path.getmtime(_so) < os.path.getmtime(_src):
    subprocess.run(["gcc", "-O3", "-march=native", "-shared", "-fPIC", "-o", _so, _src, "-lm"], check=True)
_lib = ctypes.CDLL(_so)
_D4, _D6, _I3, _I6, _I13 = ctypes.c_double * 4, ctypes.c_double * 6, ctypes.c_int * 3, ctypes.c_int * 6, ctypes.c_int * 13
_lib.partida_fut.argtypes = [ctypes.c_uint64, _D4, _D4, _I3, _I3, ctypes.c_int, ctypes.c_int, ctypes.c_int, _I6]
_lib.partida_grid.argtypes = [ctypes.c_uint64, _D6, _D6, ctypes.c_int, _D4, _D4, ctypes.c_int, _I13]
_lib.trecho_partida_fut.argtypes = [ctypes.c_uint64, _D4, _D4, _I3, _I3, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, _I6]
_D3 = ctypes.c_double * 3
_lib.config_posturas.argtypes = [_D3, _D3, _D3]
_lib.config_grid.argtypes = [ctypes.c_double] * 3
_lib.config_encaixe.argtypes = [ctypes.c_double] * 3
_lib.config_curva_meio.argtypes = [ctypes.c_double] * 2
POSTURA = {"retranca": 0, "equilibrada": 1, "ofensiva": 2}
_442 = _I3(4, 4, 2)
PLANO_PADRAO = (0.52, 0.30, 1.0, 1.0)      # fração de passe, arriscar 4ª descida, relógio por série, jogada longa sofrida


def _setores(f):
    return _D4(f["GOL"], f["DEF"], f["MEI"], f["ATA"]) if isinstance(f, dict) else _D4(f, f, f, f)


def partida_fut(rng, a, b, forma_a=None, forma_b=None, post_a="equilibrada", post_b="equilibrada", mando=True):
    """Devolve (gols, amarelos, vermelhos), cada um uma lista [casa, fora]."""
    out = _I6()
    _lib.partida_fut(rng.getrandbits(64), _setores(a), _setores(b), _I3(*forma_a) if forma_a else _442, _I3(*forma_b) if forma_b else _442,
                     POSTURA[post_a], POSTURA[post_b], int(mando), out)
    return [out[0], out[1]], [out[2], out[3]], [out[4], out[5]]


def _unidades(f):
    if isinstance(f, dict):
        return _D6(f["PASSE"], f["CORRIDA"], f["DEF_PASSE"], f["DEF_CORR"], f["K"], f["P"])
    return _D6(f, f, f, f, f, f)


def partida_grid(rng, a, b, mando=True, plano_a=PLANO_PADRAO, plano_b=PLANO_PADRAO, ot=0):
    """Devolve (pts, extra): pts = [casa, fora]; extra = dict com td, fg, turnovers, punts, campanhas e foi_ot."""
    out = _I13()
    _lib.partida_grid(rng.getrandbits(64), _unidades(a), _unidades(b), int(mando), _D4(*plano_a), _D4(*plano_b), ot, out)
    return [out[0], out[1]], dict(td=(out[2], out[3]), fg=(out[4], out[5]), to=(out[6], out[7]), punt=(out[8], out[9]), camp=(out[10], out[11]), ot=out[12])


def trecho_fut(rng, a, b, minutos, estado=None, forma_a=None, forma_b=None, post_a="equilibrada", post_b="equilibrada", mando=True):
    """Simula um trecho da partida (um tempo, por exemplo). estado é a lista de 6 inteiros devolvida pela chamada anterior."""
    out = _I6(*(estado or [0] * 6))
    _lib.trecho_partida_fut(rng.getrandbits(64), _setores(a), _setores(b), _I3(*forma_a) if forma_a else _442, _I3(*forma_b) if forma_b else _442,
                            POSTURA[post_a], POSTURA[post_b], int(mando), minutos, out)
    return list(out)


def config_posturas(defesa, ataque, ritmo):
    """Efeitos de (retranca, equilibrada, ofensiva) na DEF, no ATA e no ritmo."""
    _lib.config_posturas(_D3(*defesa), _D3(*ataque), _D3(*ritmo))


def config_grid(to_passe, to_corrida, fd_base):
    _lib.config_grid(to_passe, to_corrida, fd_base)


def config_curva_meio(c5, c6):
    """Rendimento do meio-campo com 5 e 6 jogadores (padrão 1,05 e 1,08)."""
    _lib.config_curva_meio(c5, c6)


def config_encaixe(of_eq, ret_of, eq_ret):
    """Bônus de encaixe: ofensiva sobre equilibrada (ATA), retranca sobre ofensiva (ATA), equilibrada sobre retranca (MEI)."""
    _lib.config_encaixe(of_eq, ret_of, eq_ret)
