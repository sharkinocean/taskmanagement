import React, { useState, useEffect } from 'react';
import { Form, Steps, Button, Input, TextArea, Select, InputNumber, Checkbox, message } from 'antd';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

const { Step } = Steps;
const { Option } = Select;

const TaskForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const steps = [
    { title: '基本信息', description: '填写任务基本信息' },
    { title: '调度设置', description: '配置任务调度规则' },
    { title: '执行配置', description: '设置API调用参数' },
    { title: '权限与通知', description: '配置负责人和通知方式' }
  ];

  // 验证Cron表达式
  const validateCron = (rule, value) => {
    if (!value) return Promise.resolve();
    
    // 简单验证Cron格式
    const cronPattern = /^\s*((\*|\d+(\/\d+)?|\d+-\d+|\*\/\d+)(\s+|$)){5,6}\s*$/;
    if (!cronPattern.test(value)) {
      return Promise.reject(new Error('请输入有效的Cron表达式'));
    }
    return Promise.resolve();
  };

  // 验证邮箱
  const validateEmail = (rule, value) => {
    if (!value) return Promise.resolve();
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailPattern.test(value)) {
      return Promise.reject(new Error('请输入有效的邮箱地址'));
    }
    return Promise.resolve();
  };

  // 验证Webhook URL
  const validateWebhook = (rule, value) => {
    if (!value) return Promise.resolve();
    const urlPattern = /^https?:\/\/[\w\-_]+(\.[\w\-_]+)+([\w\-\.,@?^=%&:/~\+#]*[\w\-\@?^=%&/~\+#])?$/;
    if (!urlPattern.test(value)) {
      return Promise.reject(new Error('请输入有效的Webhook URL'));
    }
    return Promise.resolve();
  };

  // 加载任务数据（编辑模式）
  useEffect(() => {
    if (id) {
      setIsEditMode(true);
      setLoading(true);
      axios.get(`/api/tasks/${id}`)
        .then(response => {
          const task = response.data;
          form.setFieldsValue({
            name: task.name,
            description: task.description,
            task_type: task.task_type,
            tags: task.tags || [],
            cron_expression: task.cron_expression,
            max_retries: task.max_retries,
            retry_delay: task.retry_delay,
            api_endpoint: task.api_endpoint,
            api_params: JSON.stringify(task.api_params, null, 2),
            auth_method: task.auth_method,
            负责人: task.负责人,
            notify_email: task.notify_email,
            notify_webhook: task.notify_webhook
          });
        })
        .catch(error => {
          message.error('加载任务数据失败');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id, form]);

  const handleNext = () => {
    form.validateFields()
      .then(() => {
        setCurrentStep(currentStep + 1);
      })
      .catch(errorInfo => {
        message.error('请填写完整并正确的信息');
      });
  };

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleFinish = () => {
    form.validateFields()
      .then(values => {
        setLoading(true);
        
        // 处理API参数
        let apiParams = {};
        try {
          apiParams = values.api_params ? JSON.parse(values.api_params) : {};
        } catch (e) {
          message.error('API参数必须是有效的JSON格式');
          setLoading(false);
          return;
        }
        
        const taskData = {
          ...values,
          api_params: apiParams
        };
        
        // 发送请求
        const request = isEditMode 
          ? axios.put(`/api/tasks/${id}`, taskData)
          : axios.post('/api/tasks', taskData);
        
        request.then(() => {
          message.success(isEditMode ? '任务更新成功' : '任务创建成功');
          navigate('/tasks');
        })
        .catch(error => {
          message.error(isEditMode ? '任务更新失败' : '任务创建失败');
        })
        .finally(() => {
          setLoading(false);
        });
      })
      .catch(errorInfo => {
        message.error('请填写完整并正确的信息');
      });
  };

  return (
    <div>
      <h2>{isEditMode ? '编辑任务' : '创建任务'}</h2>
      
      <Steps current={currentStep} style={{ margin: '24px 0' }}>
        {steps.map(item => (
          <Step key={item.title} title={item.title} description={item.description} />
        ))}
      </Steps>
      
      <Form
        form={form}
        layout="vertical"
        style={{ maxWidth: 800 }}
      >
        {/* 基本信息步骤 */}
        {currentStep === 0 && (
          <div>
            <Form.Item
              name="name"
              label="任务名称"
              rules={[{ required: true, message: '请输入任务名称' }]}
            >
              <Input placeholder="请输入任务名称" />
            </Form.Item>
            
            <Form.Item
              name="description"
              label="任务描述"
            >
              <TextArea rows={4} placeholder="请输入任务描述" />
            </Form.Item>
            
            <Form.Item
              name="task_type"
              label="任务类型"
            >
              <Select placeholder="请选择任务类型">
                <Option value="api">API调用</Option>
                <Option value="script">脚本执行</Option>
                <Option value="batch">批量处理</Option>
                <Option value="other">其他</Option>
              </Select>
            </Form.Item>
            
            <Form.Item
              name="tags"
              label="标签"
            >
              <Select mode="tags" placeholder="请输入标签">
                <Option value="daily">每日任务</Option>
                <Option value="hourly">每小时任务</Option>
                <Option value="important">重要任务</Option>
              </Select>
            </Form.Item>
          </div>
        )}
        
        {/* 调度设置步骤 */}
        {currentStep === 1 && (
          <div>
            <Form.Item
              name="cron_expression"
              label="Cron表达式"
              rules={[{ validator: validateCron }]}
            >
              <Input placeholder="例如: 0 0 * * * (每天凌晨执行)" />
            </Form.Item>
            
            <Form.Item
              name="max_retries"
              label="最大重试次数"
              initialValue={3}
            >
              <InputNumber min={0} max={10} style={{ width: '100%' }} />
            </Form.Item>
            
            <Form.Item
              name="retry_delay"
              label="重试延迟(秒)"
              initialValue={60}
            >
              <InputNumber min={0} max={3600} style={{ width: '100%' }} />
            </Form.Item>
            
            <Form.Item
              name="dependencies"
              label="依赖任务"
            >
              <Select mode="multiple" placeholder="请选择依赖任务">
                {/* TODO: 从后端获取任务列表 */}
                <Option value="1">任务1</Option>
                <Option value="2">任务2</Option>
              </Select>
            </Form.Item>
          </div>
        )}
        
        {/* 执行配置步骤 */}
        {currentStep === 2 && (
          <div>
            <Form.Item
              name="api_endpoint"
              label="API端点"
              rules={[{ required: true, message: '请输入API端点' }]}
            >
              <Input placeholder="例如: https://api.example.com/task" />
            </Form.Item>
            
            <Form.Item
              name="api_params"
              label="API参数(JSON格式)"
            >
              <TextArea
                rows={6}
                placeholder='例如: {"param1": "value1", "param2": "value2"}'
                style={{ fontFamily: 'monospace' }}
              />
            </Form.Item>
            
            <Form.Item
              name="auth_method"
              label="认证方式"
              initialValue="none"
            >
              <Select>
                <Option value="none">无</Option>
                <Option value="basic">Basic Auth</Option>
                <Option value="api_key">API Key</Option>
                <Option value="oauth2">OAuth2</Option>
              </Select>
            </Form.Item>
          </div>
        )}
        
        {/* 权限与通知步骤 */}
        {currentStep === 3 && (
          <div>
            <Form.Item
              name="负责人"
              label="负责人"
              rules={[{ required: true, message: '请输入负责人' }]}
            >
              <Input placeholder="请输入负责人姓名或工号" />
            </Form.Item>
            
            <Form.Item
              name="notify_email"
              label="失败通知邮箱"
              rules={[{ validator: validateEmail }]}
            >
              <Input placeholder="请输入邮箱地址" />
            </Form.Item>
            
            <Form.Item
              name="notify_webhook"
              label="失败通知Webhook"
              rules={[{ validator: validateWebhook }]}
            >
              <Input placeholder="请输入Webhook URL" />
            </Form.Item>
          </div>
        )}
      </Form>
      
      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between' }}>
        {currentStep > 0 && (
          <Button onClick={handlePrevious}>上一步</Button>
        )}
        
        {currentStep < steps.length - 1 ? (
          <Button type="primary" onClick={handleNext}>下一步</Button>
        ) : (
          <Button type="primary" onClick={handleFinish} loading={loading}>
            {isEditMode ? '更新任务' : '创建任务'}
          </Button>
        )}
      </div>
    </div>
  );
};

export default TaskForm;