import numpy as np
import matplotlib.pyplot as plt
import pymc as pm
import arviz as az
# from scipy import stats
import scipy
print(f"Matplotlib version: {plt.matplotlib.__version__}")
print('numpy:', np.__version__)
print('pymc:', pm.__version__)
print('arviz:', az.__version__)
print('scipy:', scipy.__version__)
# 设置中文字体
plt.rcParams['font.sans-serif'] = ['SimHei', 'Microsoft YaHei', 'DejaVu Sans']  # 使用的中文字体
plt.rcParams['axes.unicode_minus'] = False  # 正确显示负号


def main():

    # 生成示例数据（包含变点）
    np.random.seed(42)
    n = 200
    change_point = 100

    # 前半段数据：均值=0，标准差=1
    data1 = np.random.normal(0, 1, change_point)
    # 后半段数据：均值=2，标准差=1.5
    data2 = np.random.normal(2, 1.5, n - change_point)
    data = np.concatenate([data1, data2])

    # 贝叶斯变点检测模型
    with pm.Model() as change_point_model:
        # 变点位置（先验均匀分布）
        tau = pm.DiscreteUniform("tau", lower=1, upper=n - 1)

        # 两段的均值和标准差
        mu1 = pm.Normal("mu1", mu=0, sigma=10)
        mu2 = pm.Normal("mu2", mu=0, sigma=10)
        sigma1 = pm.HalfNormal("sigma1", sigma=5)
        sigma2 = pm.HalfNormal("sigma2", sigma=5)

        # 分段似然函数
        likelihood = pm.Normal(
            "likelihood",
            mu=pm.math.switch(pm.math.le(np.arange(n), tau), mu1, mu2),
            sigma=pm.math.switch(pm.math.le(np.arange(n), tau), sigma1, sigma2),
            observed=data
        )

        # 采样
        trace = pm.sample(2000, tune=1000, chains=2, return_inferencedata=True)

    # 分析结果
    print("变点位置统计:")
    print(trace.posterior["tau"].mean().item(), "+/-", trace.posterior["tau"].std().item())

    # 可视化
    fig, axes = plt.subplots(2, 2, figsize=(12, 8))

    # 原始数据
    axes[0, 0].plot(data, alpha=0.7)
    axes[0, 0].axvline(x=change_point, color='r', linestyle='--', label='真实变点')
    axes[0, 0].set_title("原始数据（红色虚线为真实变点）")
    axes[0, 0].legend()

    # 变点后验分布
    axes[0, 1].hist(trace.posterior["tau"].values.flatten(), bins=30, alpha=0.7)
    axes[0, 1].axvline(x=change_point, color='r', linestyle='--')
    axes[0, 1].set_title("变点位置后验分布")
    axes[0, 1].set_xlabel("变点位置")

    # 参数后验分布
    axes[1, 0].hist(trace.posterior["mu1"].values.flatten(), alpha=0.5, label='mu1', bins=30)
    axes[1, 0].hist(trace.posterior["mu2"].values.flatten(), alpha=0.5, label='mu2', bins=30)
    axes[1, 0].set_title("均值参数后验分布")
    axes[1, 0].legend()

    axes[1, 1].hist(trace.posterior["sigma1"].values.flatten(), alpha=0.5, label='sigma1', bins=30)
    axes[1, 1].hist(trace.posterior["sigma2"].values.flatten(), alpha=0.5, label='sigma2', bins=30)
    axes[1, 1].set_title("标准差参数后验分布")
    axes[1, 1].legend()

    plt.tight_layout()
    plt.show()

    # 计算平稳性概率
    tau_samples = trace.posterior["tau"].values.flatten()
    prob_stationary = np.sum(tau_samples == (n - 1)) / len(tau_samples)  # 变点在最后表示平稳
    print(f"\n数据完全平稳的概率: {prob_stationary:.4f}")


if __name__ == '__main__':
    main()