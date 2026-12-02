/* Count IP bytes at the add-on cgroup. Link file descriptors own attachment lifetime. */
#define _GNU_SOURCE
#include <errno.h>
#include <linux/bpf.h>
#include <stdint.h>
#include <sys/syscall.h>
#include <unistd.h>

#define INSN(c, d, s, o, i) { .code = c, .dst_reg = d, .src_reg = s, .off = o, .imm = i }
#define USER_PTR(p) ((uint64_t)(uintptr_t)(p))

static int bpf(enum bpf_cmd command, union bpf_attr *attr)
{
    return syscall(SYS_bpf, command, attr, sizeof(*attr));
}

static int counter_link(int cgroup, int map, int key, enum bpf_attach_type direction)
{
    struct bpf_insn program[] = {
        INSN(BPF_LDX | BPF_MEM | BPF_W, BPF_REG_6, BPF_REG_1, 0, 0),
        INSN(BPF_ST | BPF_MEM | BPF_W, BPF_REG_10, 0, -4, key),
        INSN(BPF_ALU64 | BPF_MOV | BPF_X, BPF_REG_2, BPF_REG_10, 0, 0),
        INSN(BPF_ALU64 | BPF_ADD | BPF_K, BPF_REG_2, 0, 0, -4),
        INSN(BPF_LD | BPF_DW | BPF_IMM, BPF_REG_1, BPF_PSEUDO_MAP_FD, 0, map),
        INSN(0, 0, 0, 0, 0),
        INSN(BPF_JMP | BPF_CALL, 0, 0, 0, BPF_FUNC_map_lookup_elem),
        INSN(BPF_JMP | BPF_JEQ | BPF_K, BPF_REG_0, 0, 1, 0),
        INSN(BPF_STX | BPF_XADD | BPF_DW, BPF_REG_0, BPF_REG_6, 0, 0),
        INSN(BPF_ALU64 | BPF_MOV | BPF_K, BPF_REG_0, 0, 0, 1),
        INSN(BPF_JMP | BPF_EXIT, 0, 0, 0, 0),
    };
    union bpf_attr load = {
        .prog_type = BPF_PROG_TYPE_CGROUP_SKB,
        .expected_attach_type = direction,
        .insn_cnt = sizeof(program) / sizeof(program[0]),
        .insns = USER_PTR(program),
        .license = USER_PTR("GPL"),
    };
    int prog = bpf(BPF_PROG_LOAD, &load);
    if (prog < 0)
        return -errno;
    union bpf_attr attach = {
        .link_create = { .prog_fd = prog, .target_fd = cgroup, .attach_type = direction },
    };
    int link = bpf(BPF_LINK_CREATE, &attach);
    int result = link < 0 ? -errno : link;
    close(prog);
    return result;
}

int open_counter(int cgroup, int fds[3])
{
    union bpf_attr attr = {
        .map_type = BPF_MAP_TYPE_ARRAY,
        .key_size = sizeof(uint32_t),
        .value_size = sizeof(uint64_t),
        .max_entries = 2,
    };
    int map = bpf(BPF_MAP_CREATE, &attr);
    if (map < 0)
        return -errno;
    int ingress = counter_link(cgroup, map, 0, BPF_CGROUP_INET_INGRESS);
    if (ingress < 0) {
        close(map);
        return ingress;
    }
    int egress = counter_link(cgroup, map, 1, BPF_CGROUP_INET_EGRESS);
    if (egress < 0) {
        close(ingress);
        close(map);
        return egress;
    }
    fds[0] = map;
    fds[1] = ingress;
    fds[2] = egress;
    return 0;
}

int read_counter(int map, uint64_t totals[2])
{
    for (uint32_t key = 0; key < 2; key++) {
        union bpf_attr attr = {
            .map_fd = map, .key = USER_PTR(&key), .value = USER_PTR(&totals[key]),
        };
        if (bpf(BPF_MAP_LOOKUP_ELEM, &attr) < 0)
            return -errno;
    }
    return 0;
}
