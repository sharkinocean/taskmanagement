import React, { useEffect, useState } from 'react';
import { Table, Input, Button, Space, Tag, Modal, message } from 'antd';
import { SearchOutlined, PlayCircleOutlined, PauseCircleOutlined, PlaySquareOutlined, DeleteOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import axios from 'axios';
import { Link } from 'react-router-dom';

const { Search } = Input;

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10
  });
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState(null);

  // 状态颜色映射
  const statusColorMap = {
    running: 'green',
    completed: 'blue',
    failed: 'red',
    paused: 'gold'
  };

  // 状态文本映射
  const statusTextMap = {
    running: '运行中',
    completed: '已完成',
    failed: '已失败',
    paused: '暂停'
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/tasks', {
        params: {
          page: pagination.current,
          pageSize: pagination.pageSize,
          search: searchText
        }
      });
      setTasks(response.data.tasks);
      setTotal(response.data.total);
    } catch (error) {
      message.error('获取任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [pagination, searchText]);

  const handleTableChange = (pagination) => {
    setPagination(pagination);
  };

  const handleSearch = (value) => {
    setSearchText(value);
    setPagination({ ...pagination, current: 1 });
  };

  const handleStartTask = async (taskId) => {
    try {
      await axios.post(`/api/tasks/${taskId}/start`);
      message.success('任务已启动');
      fetchTasks();
    } catch (error) {
      message.error('启动任务失败');
    }
  };

  const handlePauseTask = async (taskId) => {
    try {
      await axios.post(`/api/tasks/${taskId}/pause`);
      message.success('任务已暂停');
      fetchTasks();
    } catch (error) {
      message.error('暂停任务失败');
    }
  };

  const handleExecuteTask = async (taskId) => {
    try {
      await axios.post(`/api/tasks/${taskId}/execute`);
      message.success('任务已开始执行');
      fetchTasks();
    } catch (error) {
      message.error('执行任务失败');
    }
  };

  const handleDeleteTask = async () => {
    if (!taskToDelete) return;
    
    setConfirmLoading(true);
    try {
      await axios.delete(`/api/tasks/${taskToDelete.id}`);
      message.success('任务已删除');
      setDeleteModalVisible(false);
      setTaskToDelete(null);
      fetchTasks();
    } catch (error) {
      message.error('删除任务失败');
    } finally {
      setConfirmLoading(false);
    }
  };

  const columns = [
    {
      title: '任务名称',
      dataIndex: 'name',
      key: 'name',
      render: (text, record) => <Link to={`/tasks/${record.id}`}>{text}</Link>
    },
    {
      title: '任务类型',
      dataIndex: 'task_type',
      key: 'task_type'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={statusColorMap[status]}>
          {statusTextMap[status]}
        </Tag>
      )
    },
    {
      title: '负责人',
      dataIndex: '负责人',
      key: '负责人'
    },
    {
      title: '创建人',
      dataIndex: 'creator',
      key: 'creator'
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time) => new Date(time).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space size="middle">
          <Button
            type="text"
            icon={<EyeOutlined />}
            onClick={() => window.location.href = `/tasks/${record.id}`}
          >
            查看
          </Button>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => window.location.href = `/tasks/${record.id}/edit`}
          >
            编辑
          </Button>
          {record.status === 'paused' ? (
            <Button
              type="text"
              icon={<PlayCircleOutlined />}
              onClick={() => handleStartTask(record.id)}
              style={{ color: '#52c41a' }}
            >
              启动
            </Button>
          ) : (
            <Button
              type="text"
              icon={<PauseCircleOutlined />}
              onClick={() => handlePauseTask(record.id)}
              style={{ color: '#faad14' }}
            >
              暂停
            </Button>
          )}
          <Button
            type="text"
            icon={<PlaySquareOutlined />}
            onClick={() => handleExecuteTask(record.id)}
            style={{ color: '#1890ff' }}
          >
            立即执行
          </Button>
          <Button
            type="text"
            icon={<DeleteOutlined />}
            onClick={() => {
              setTaskToDelete(record);
              setDeleteModalVisible(true);
            }}
            style={{ color: '#f5222d' }}
          >
            删除
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <h2>任务列表</h2>
        <Link to="/tasks/create">
          <Button type="primary">创建任务</Button>
        </Link>
      </div>
      
      <Search
        placeholder="搜索任务名、创建人、任务类型"
        allowClear
        enterButton={<SearchOutlined />}
        size="middle"
        onSearch={handleSearch}
        onChange={(e) => setSearchText(e.target.value)}
        style={{ marginBottom: 16 }}
      />
      
      <Table
        columns={columns}
        dataSource={tasks}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          total: total,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
          showTotal: (total) => `共 ${total} 条记录`
        }}
        onChange={handleTableChange}
        expandable={{
          expandedRowRender: (record) => (
            <div>
              <h4>任务描述</h4>
              <p>{record.description || '无'}</p>
              <h4>API 端点</h4>
              <p>{record.api_endpoint || '无'}</p>
              <h4>优先级</h4>
              <p>{record.priority}</p>
            </div>
          )
        }}
      />

      {/* 删除确认模态框 */}
      <Modal
        title="确认删除任务"
        open={deleteModalVisible}
        onOk={handleDeleteTask}
        confirmLoading={confirmLoading}
        onCancel={() => setDeleteModalVisible(false)}
        okText="删除"
        cancelText="取消"
        okType="danger"
      >
        <p>确定要删除任务 <strong>{taskToDelete?.name}</strong> 吗？</p>
        <p style={{ color: '#f5222d', marginTop: 16 }}>此操作不可恢复，请谨慎操作！</p>
      </Modal>
    </div>
  );
};

export default TaskList;