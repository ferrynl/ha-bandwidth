"""Opt-in IP accounting for the add-on's own cgroup v2."""
import ctypes
import os
import re
import uuid
from pathlib import Path


def container_id():
    """Find Docker's immutable container ID in its hostname bind mount."""
    for line in Path("/proc/self/mountinfo").read_text().splitlines():
        fields = line.split()
        if fields[4] == "/etc/hostname":
            match = re.search(r"/containers/([0-9a-f]{64})/hostname$", fields[3])
            if match:
                return match[1]
    raise ValueError("De eigen Docker-container kon niet worden vastgesteld.")


class SelfTraffic:
    def __init__(self):
        self.container_id = container_id()
        group = next((line[3:] for line in Path("/proc/self/cgroup").read_text().splitlines()
                      if line.startswith("0::")), None)
        if group is None or not group.startswith("/") or ".." in Path(group).parts:
            raise ValueError("Een eigen cgroup v2 is vereist.")
        root = Path("/sys/fs/cgroup")
        path = root / group.lstrip("/")
        fd = os.open(path, os.O_RDONLY | os.O_DIRECTORY | os.O_CLOEXEC)
        try:
            # Access through the open directory so the check and attachment use the same cgroup.
            verified = Path(f"/proc/self/fd/{fd}")
            processes = (verified / "cgroup.procs").read_text().split()
            stats = dict(line.split() for line in (verified / "cgroup.stat").read_text().splitlines())
            if (str(os.getpid()) not in processes or "0" in processes or stats.get("nr_descendants") != "0"
                    or (group != "/" and self.container_id not in path.name)):
                raise ValueError("De cgroup kon niet als afgeschermde add-on-cgroup worden bevestigd.")
            self.library = ctypes.CDLL(str(Path(__file__).with_name("libha_bandwidth_traffic.so")))
            self.library.open_counter.argtypes = [ctypes.c_int, ctypes.POINTER(ctypes.c_int)]
            self.library.read_counter.argtypes = [ctypes.c_int, ctypes.POINTER(ctypes.c_uint64)]
            fds = (ctypes.c_int * 3)()
            self.check(self.library.open_counter(fd, fds))
            self.fds = tuple(fds)
        finally:
            os.close(fd)
        self.generation = uuid.uuid4().hex

    @staticmethod
    def check(code):
        if code < 0:
            raise OSError(-code, os.strerror(-code))

    def reading(self, container):
        totals = (ctypes.c_uint64 * 2)()
        self.check(self.library.read_counter(self.fds[0], totals))
        name = container["Names"][0].lstrip("/")
        return self.generation, "app", name, "HA-Bandwidth", totals[0], totals[1]
