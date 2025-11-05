import React, { useEffect, useState } from 'react';
import { Card, Tabs, Button, Space, Tag, Timeline, Spin, message } from 'antd';
import { EditOutlined, PlayCircleOutlined, PauseCircleOutlined, PlaySquareOutlined, DeleteOutlined } from '@ant-design/icons';
import { Link, useParams } from 'react-router-dom';
import axios from 'axios';
import { io } from 'socket.io-client';

const { TabPane } = Tabs;

const TaskDetail = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [executions, setExecutions] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);

  // 状态颜色映射
  const statusColorMap = {
    running: 'green',
    completed: 'blue',
    failed: 'red',
    paused: 'gold',
    pending: 'gray'
  };

  // 状态文本映射
  const statusTextMap = {
    running: '运行中',
    completed: '已完成',
    failed: '已失败',
    paused: '暂停',
    pending: '待执行'
  };

  const fetchTask = async () => {
    try {
      const response = await axios.get(`/api/tasks/${id}`);
      setTask(response.data);
    } catch (error) {
      message.error('获取任务详情失败');
    }
  };

  const fetchExecutions = async () => {
    try {
      const response = await axios.get('/api/task-executions', {
        params: {
          task_id: id,
          limit: 10
        }
      });
      setExecutions(response.data);
    } catch (error) {
      message.error('获取执行历史失败');
    }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchTask(), fetchExecutions()]).finally(() => {
      setLoading(false);
    });

    // 初始化WebSocket连接
    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('WebSocket connected');
    });

    newSocket.on('task_execution_complete', (data) => {
      if (data.task_id === parseInt(id)) {
        fetchExecutions();
        message.info(`任务执行完成: ${data.status}`);
      }
    });

    return () => {
      newSocket.close();
    };
  }, [id]);

  const handleStartTask = async () => {
    try {
      await axios.post(`/api/tasks/${id}/start`);
      message.success('任务已启动');
      fetchTask();
    } catch (error) {
      message.error('启动任务失败');
    }
  };

  const handlePauseTask = async () => {
    try {
      await axios.post(`/api/tasks/${id}/pause`);
      message.success('任务已暂停');
      fetchTask();
    } catch (error) {
      message.error('暂停任务失败');
    }
  };

  const handleExecuteTask = async () => {
    try {
      await axios.post(`/api/tasks/${id}/execute`);
      message.success('任务已开始执行');
      fetchExecutions();
    } catch (error) {
      message.error('执行任务失败');
    }
  };

  if (loading || !task) {
    return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>任务详情</h2>
        <Space>
          <Link to={`/tasks/${id}/edit`}>
            <Button type="primary" icon={<EditOutlined />}>编辑任务</Button>
          </Link>
          {task.status === 'paused' ? (
            <Button
              icon={<PlayCircleOutlined />}
              onClick={handleStartTask}
              style={{ color: '#52c41a', borderColor: '#52c41a' }}
            >
              启动
            </Button>
          ) : (
            <Button
              icon={<PauseCircleOutlined />}
              onClick={handlePauseTask}
              style={{ color: '#faad14', borderColor: '#faad14' }}
            >
              暂停
            </Button>
          )}
          <Button
            icon={<PlaySquareOutlined />}
            onClick={handleExecuteTask}
            style={{ color: '#1890ff', borderColor: '#1890ff' }}
          >
            立即执行
          </Button>
          <Button
            icon={<DeleteOutlined />}
            onClick={() => {
              // TODO: 实现删除功能
              message.warning('删除功能待实现');
            }}
            style={{ color: '#f5222d', borderColor: '#f5222d' }}
          >
            删除
          </Button>
        </Space>
      </div>

      <Card title="基本信息" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
          <div>
            <strong>任务名称:</strong> {task.name}
          </div>
          <div>
            <strong>任务类型:</strong> {task.task_type || '无'}
          </div>
          <div>
            <strong>状态:</strong> <Tag color={statusColorMap[task.status]}>{statusTextMap[task.status]}</Tag>
          </div>
          <div>
            <strong>负责人:</strong> {task.负责人 || '无'}
          </div>
          <div>
            <strong>创建人:</strong> {task.creator || '无'}
          </div>
          <div>
            <strong>优先级:</strong> {task.priority}
          </div>
          <div style={{ gridColumn: '1 / 3' }}>
            <strong>描述:</strong> {task.description || '无'}
          </div>
        </div>
      </Card>

      <Card title="配置参数" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 16 }}>
          <div>
            <strong>Cron表达式:</strong> {task.cron_expression || '无'}
          </div>
          <div>
            <strong>API端点:</strong> {task.api_endpoint || '无'}
          </div>
          <div>
            <strong>认证方式:</strong> {task.auth_method}
          </div>
          <div>
            <strong>最大重试次数:</strong> {task.max_retries}
          </div>
          <div>
            <strong>重试延迟:</strong> {task.retry_delay}秒
          </div>
          <div>
            <strong>依赖任务:</strong> {task.dependencies?.length || 0}个
          </div>
        </div>
      </Card>

      <Tabs defaultActiveKey="1">
        <TabPane tab="运行历史" key="1">
          <Timeline>
            {executions.map((execution) => (
              <Timeline.Item
                key={execution.id}
                color={execution.status === 'completed' ? 'green' : execution.status === 'failed' ? 'red' : 'blue'}
              >
                <div>
                  <strong>执行ID:</strong> {execution.execution_id}
                </div>
                <div>
                  <strong>状态:</strong> <Tag color={statusColorMap[execution.status]}>{statusTextMap[execution.status]}</Tag>
                </div>
                <div>
                  <strong>开始时间:</strong> {new Date(execution.start_time).toLocaleString()}
                </div>
                {execution.end_time && (
                  <div>
                    <strong>结束时间:</strong> {new Date(execution.end_time).toLocaleString()}
                  </div>
                )}
                {execution.duration && (
                  <div>
                    <strong>执行时长:</strong> {execution.duration}秒
                  </div>
                )}
                {execution.error_message && (
                  <div style={{ color: '#f5222d', marginTop: 8 }}>
                    <strong>错误信息:</strong> {execution.error_message}
                  </div>
                )}
              </Timeline.Item>
            ))}
          </Timeline>
        </TabPane>
        <TabPane tab="实时日志" key="2">
          <Card>
            <div style={{ height: 400, overflowY: 'auto', backgroundColor: '#f0f2f5', padding: 16, borderRadius: 4 }}>
              {logs.length > 0 ? (
                logs.map((log, index) => (
                  <div key={index} style={{ marginBottom: 8 }}>
                    <span style={{ color: '#999', marginRight: 16 }}>{log.timestamp}</span>
                    <span>{log.message}</span>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', color: '#999', padding: 50 }}>
                  暂无日志
                </div>
              )}
            </div>
          </Card>
        </TabPane>
        <TabPane tab="触发历史" key="3">
          <div style={{ padding: 16 }}>
            <p>触发历史功能待实现</p>
          </div>
        </TabPane>
      </Tabs>
    </div>
  );
};

export default TaskDetail;